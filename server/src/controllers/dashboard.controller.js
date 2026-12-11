const dashboardService = require('../services/dashboard.service')
const asyncHandler = require('../utils/asyncHandler')

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getSummary()
  res.status(200).json(summary)
})

module.exports = { getSummary }
