// The fixed lists the app uses: plan categories, profile interests and review tags.
//
// They are defined once, in the frontend's src/data/categories.js, and the
// backend reads that same file. That way the two sides can never disagree
// about which categories or tags exist.
import { CATEGORIES, INTERESTS, REVIEW_TAGS } from '../../../src/data/categories.js'

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id)
export { INTERESTS, REVIEW_TAGS }
