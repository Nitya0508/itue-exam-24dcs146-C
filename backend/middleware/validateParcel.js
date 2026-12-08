const ALLOWED_SERVICES = ['standard', 'express'];

/**
 * Pre-database input validator for POST /api/v1/parcels.
 * Ensures destinationCity is non-empty, weightKg is a valid number, and serviceType is allowed.
 */
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (typeof originHubId !== 'string' || !originHubId.trim()) {
    errors.push('originHubId is required');
  }

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('destinationCity must be a non-empty string');
  }

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    errors.push('weightKg must be a valid number');
  }

  if (!ALLOWED_SERVICES.includes(serviceType)) {
    errors.push("serviceType must be either 'standard' or 'express'");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  return next();
}

module.exports = validateParcel;
