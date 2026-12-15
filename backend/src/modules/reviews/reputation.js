import mongoose from 'mongoose'
import { Review } from './review.model.js'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
const EMPTY_REPUTATION = { average: 0, count: 0, tags: [] }

// Works out the public reputation of several people at once.
// Returns a Map: userId (as a string) → { average, count, tags }.
//
// A review counts once it is revealed (both people rated each other),
// or once 7 days have passed since the plan ended.
export async function getReputations(userIds) {
  // aggregate() does not convert strings to ObjectIds for us (find() does), so we do it here.
  const ids = userIds.map((id) => new mongoose.Types.ObjectId(String(id)))
  const weekAgo = new Date(Date.now() - SEVEN_DAYS_MS)

  // The aggregation pipeline: MongoDB runs these stages one after another.
  const rows = await Review.aggregate([
    // 1. Keep only reviews about these people that already count.
    {
      $match: {
        revieweeId: { $in: ids },
        $or: [{ revealed: true }, { eventEndAt: { $lte: weekAgo } }],
      },
    },
    // 2. One row per person: their average, who rated them, and all their tags.
    {
      $group: {
        _id: '$revieweeId',
        average: { $avg: '$overall' },
        reviewers: { $addToSet: '$reviewerId' }, // count = different people, not reviews
        tags: { $push: '$tags' }, // a list of tag lists
      },
    },
  ])

  const reputations = new Map()
  for (const id of ids) {
    reputations.set(String(id), EMPTY_REPUTATION)
  }
  for (const row of rows) {
    reputations.set(String(row._id), {
      average: Math.round(row.average * 10) / 10, // one decimal, e.g. 4.7
      count: row.reviewers.length,
      tags: topTags(row.tags.flat(), 3),
    })
  }
  return reputations
}

// The `howMany` most common tags, e.g. ['Friendly', 'On time', 'Great host'].
function topTags(tags, howMany) {
  const counts = {}
  for (const tag of tags) {
    counts[tag] = (counts[tag] || 0) + 1
  }
  return Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a])
    .slice(0, howMany)
}
