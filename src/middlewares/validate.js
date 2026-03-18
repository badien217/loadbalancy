const { badRequest } = require('../utils/response');
const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly:   false, 
    stripUnknown: true,  
    convert:      true,
  });

  if (error) {
    const message = error.details.map((d) => d.message).join('; ');
    return badRequest(res, message, 'VALIDATION_ERROR');
  }

  req[source] = value;
  next();
};

module.exports = validate;