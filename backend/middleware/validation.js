const Joi = require('joi');

const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((d) => d.message.replace(/"/g, "'"));
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    req[property] = value;
    next();
  };
};

// Auth schemas
const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      'string.pattern.base': 'Password must contain uppercase, lowercase, and a number',
    }),
  role: Joi.string().valid('viewer', 'editor', 'admin').default('editor'),
  organization: Joi.string().max(100).default('default'),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// Video schemas
const videoMetaSchema = Joi.object({
  title: Joi.string().max(200).required(),
  description: Joi.string().max(2000).allow('').default(''),
  tags: Joi.alternatives().try(
    Joi.array().items(Joi.string().max(50)),
    Joi.string()
  ).default([]),
  category: Joi.string().max(100).default('uncategorized'),
  isPublic: Joi.boolean().default(false),
});

const updateVideoSchema = Joi.object({
  title: Joi.string().max(200),
  description: Joi.string().max(2000).allow(''),
  tags: Joi.array().items(Joi.string().max(50)),
  category: Joi.string().max(100),
  isPublic: Joi.boolean(),
});

const userUpdateSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30),
  email: Joi.string().email(),
  role: Joi.string().valid('viewer', 'editor', 'admin'),
  isActive: Joi.boolean(),
  organization: Joi.string().max(100),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  videoMetaSchema,
  updateVideoSchema,
  userUpdateSchema,
};
