export const getPagination = (query, defaults = {}) => {
  const page = Math.max(
    1,
    Number.parseInt(query.page, 10) || defaults.page || 1,
  );
  const limit = Math.min(
    defaults.maxLimit || 100,
    Math.max(1, Number.parseInt(query.limit, 10) || defaults.limit || 20),
  );
  return { page, limit, skip: (page - 1) * limit };
};

export const paginationMeta = (total, page, limit) => {
  return { total, page, limit, pages: Math.ceil(total / limit) };
};
