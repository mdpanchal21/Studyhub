import Activity from '../models/Activity.js'

export const getActivities = async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query
    const query = { user: req.user._id }

    if (type) {
      query.type = { $in: type.split(',') }
    }

    const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit)
    const total = await Activity.countDocuments(query)
    const activities = await Activity.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Math.max(1, parseInt(limit)))

    res.json({
      activities,
      pagination: {
        page: Math.max(1, parseInt(page)),
        limit: Math.max(1, parseInt(limit)),
        total,
        pages: Math.ceil(total / Math.max(1, parseInt(limit))),
      },
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
