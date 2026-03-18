const Joi = require('joi');
const buySchema = Joi.object({
  userId: Joi.number().integer().positive().required()
    .messages({
      'number.base':     'userId phải là số',
      'number.positive': 'userId không hợp lệ',
      'any.required':    'userId là bắt buộc',
    }),

  quantity: Joi.number().integer().min(1).max(1).default(1)
    .messages({
      'number.max': 'Flash sale chỉ cho mua tối đa 1 sản phẩm',
    }),

  idempotencyKey: Joi.string().uuid().required()
    .messages({
      'string.guid':  'idempotencyKey phải là UUID hợp lệ',
      'any.required': 'idempotencyKey là bắt buộc',
    }),
});
const statusSchema = Joi.object({
  flashSaleId: Joi.number().integer().positive().default(1),
});

module.exports = { buySchema, statusSchema };