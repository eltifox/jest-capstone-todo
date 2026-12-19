import {
  createTask,
  toggleTask,
  addTask,
  removeTask,
  findTask,
  countActive,
  summarizeTasks,
  loadTasks,
  scheduleAutosave,
  filterActive,
  renameTask,
} from "./todo";

describe("createTask", () => {
  test("создаёт активную задачу", () => {
    expect(createTask("Хлеб")).toEqual({ title: "Хлеб", done: false });
  });

  test.each([[""], [null], [undefined]])(
    "бросает ошибку на входе %p",
    (bad) => {
      expect(() => createTask(bad)).toThrow("Название задачи обязательно");
    }
  );
});

describe("toggleTask", () => {
  test("делает активную задачу выполненной", () => {
    const task = { title: "Хлеб", done: false };
    expect(toggleTask(task)).toEqual({ title: "Хлеб", done: true });
  });

  test("делает выполненную задачу активной", () => {
    const task = { title: "Хлеб", done: true };
    expect(toggleTask(task)).toEqual({ title: "Хлеб", done: false });
  });

  test("не меняет исходную задачу и возвращает копию", () => {
    const task = Object.freeze({ title: "Хлеб", done: false });
    const result = toggleTask(task);

    expect(task).toEqual({ title: "Хлеб", done: false });
    expect(result).not.toBe(task);
  });
});

describe("addTask", () => {
  test("возвращает новый массив с добавленной задачей", () => {
    const tasks = [{ title: "Хлеб", done: false }];
    expect(addTask(tasks, "Молоко")).toEqual([
      { title: "Хлеб", done: false },
      { title: "Молоко", done: false },
    ]);
  });

  test("не меняет исходный массив", () => {
    const tasks = Object.freeze([{ title: "Хлеб", done: false }]);
    const result = addTask(tasks, "Молоко");

    expect(tasks).toHaveLength(1);
    expect(result).not.toBe(tasks);
  });

  test("бросает ошибку на пустом названии", () => {
    expect(() => addTask([], "")).toThrow("Название задачи обязательно");
  });
});

describe("removeTask", () => {
  const tasks = Object.freeze([
    { title: "Хлеб", done: false },
    { title: "Молоко", done: true },
  ]);

  test("возвращает массив без удалённой задачи", () => {
    expect(removeTask(tasks, "Хлеб")).toEqual([
      { title: "Молоко", done: true },
    ]);
  });

  test("не меняет исходный массив", () => {
    const result = removeTask(tasks, "Хлеб");

    expect(tasks).toHaveLength(2);
    expect(result).not.toBe(tasks);
  });

  test("если такой задачи нет, возвращает равный массив", () => {
    expect(removeTask(tasks, "Сыр")).toEqual(tasks);
  });
});

describe("findTask", () => {
  const tasks = [
    { title: "Хлеб", done: false },
    { title: "Молоко", done: true },
  ];

  test("находит задачу по названию", () => {
    expect(findTask(tasks, "Молоко")).toBeDefined();
    expect(findTask(tasks, "Молоко")).toEqual({ title: "Молоко", done: true });
  });

  test("возвращает undefined, если задачи нет", () => {
    expect(findTask(tasks, "Сыр")).toBeUndefined();
  });
});

describe("countActive", () => {
  test("на пустом списке возвращает 0", () => {
    expect(countActive([])).toBe(0);
  });

  test("считает только невыполненные задачи", () => {
    const tasks = [
      { title: "Хлеб", done: false },
      { title: "Молоко", done: true },
      { title: "Сыр", done: false },
    ];
    expect(countActive(tasks)).toBe(2);
  });

  test("если все выполнены, возвращает 0", () => {
    expect(countActive([{ title: "Хлеб", done: true }])).toBe(0);
  });
});

describe("summarizeTasks", () => {
  const tasks = [
    { title: "Хлеб", done: false },
    { title: "Молоко", done: true },
    { title: "Сыр", done: false },
  ];

  test("совпадает со снимком", () => {
    expect(summarizeTasks(tasks)).toMatchSnapshot();
  });

  test("считает всё верно", () => {
    expect(summarizeTasks(tasks)).toEqual({
      total: 3,
      active: 2,
      done: 1,
      titles: ["Хлеб", "Молоко", "Сыр"],
    });
  });

  test("на пустом списке возвращает нули и пустой массив", () => {
    expect(summarizeTasks([])).toEqual({
      total: 0,
      active: 0,
      done: 0,
      titles: [],
    });
  });
});

describe("loadTasks", () => {
  test("превращает названия из api в задачи", async () => {
    const api = {
      fetchTitles: jest.fn().mockResolvedValue(["Хлеб", "Молоко"]),
    };

    const tasks = await loadTasks(api);

    expect(tasks).toEqual([
      { title: "Хлеб", done: false },
      { title: "Молоко", done: false },
    ]);
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });

  test("пробрасывает ошибку сети", async () => {
    const api = {
      fetchTitles: jest.fn().mockRejectedValue(new Error("Сеть недоступна")),
    };

    await expect(loadTasks(api)).rejects.toThrow("Сеть недоступна");
    expect(api.fetchTitles).toHaveBeenCalledTimes(1);
  });
});

describe("scheduleAutosave", () => {
  const tasks = [{ title: "Хлеб", done: false }];

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("вызывает save только после задержки", () => {
    const storage = { save: jest.fn() };

    scheduleAutosave(storage, tasks, 500);

    expect(storage.save).not.toHaveBeenCalled();
    jest.advanceTimersByTime(500);
    expect(storage.save).toHaveBeenCalledTimes(1);
    expect(storage.save).toHaveBeenCalledWith(tasks);
  });

  test("по умолчанию задержка 1000 мс", () => {
    const storage = { save: jest.fn() };

    scheduleAutosave(storage, tasks);

    jest.advanceTimersByTime(999);
    expect(storage.save).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(storage.save).toHaveBeenCalledWith(tasks);
  });

  test("возвращает id таймера, которым можно отменить сохранение", () => {
    const storage = { save: jest.fn() };

    const id = scheduleAutosave(storage, tasks);
    expect(id).toBeDefined();

    clearTimeout(id);
    jest.advanceTimersByTime(1000);
    expect(storage.save).not.toHaveBeenCalled();
  });
});

describe("filterActive", () => {
  test("оставляет только невыполненные задачи", () => {
    const tasks = Object.freeze([
      { title: "Хлеб", done: false },
      { title: "Молоко", done: true },
    ]);

    expect(filterActive(tasks)).toEqual([{ title: "Хлеб", done: false }]);
    expect(tasks).toHaveLength(2);
  });
});

describe("renameTask", () => {
  const tasks = Object.freeze([
    { title: "Хлеб", done: false },
    { title: "Молоко", done: true },
  ]);

  test("переименовывает нужную задачу", () => {
    expect(renameTask(tasks, "Хлеб", "Батон")).toEqual([
      { title: "Батон", done: false },
      { title: "Молоко", done: true },
    ]);
  });

  test("не меняет исходный массив", () => {
    renameTask(tasks, "Хлеб", "Батон");
    expect(tasks[0]).toEqual({ title: "Хлеб", done: false });
  });

  test("бросает ошибку на пустом новом названии", () => {
    expect(() => renameTask(tasks, "Хлеб", "")).toThrow(
      "Название задачи обязательно"
    );
  });
});
