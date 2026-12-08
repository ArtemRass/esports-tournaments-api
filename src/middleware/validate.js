/**
 * Валидация входных данных по схемам Zod.
 * Проверенные и приведённые к нужным типам значения сохраняются в req.valid.
 * Ошибка ZodError перехватывается централизованным обработчиком (400).
 */
export function validate(schemas) {
  return (req, res, next) => {
    req.valid = {};
    for (const part of ['params', 'query', 'body']) {
      if (schemas[part]) {
        req.valid[part] = schemas[part].parse(req[part] ?? {});
      }
    }
    next();
  };
}
