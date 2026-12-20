import { handleJobsInternships } from '../../server/jobServeApi.mjs'

export default async function handler(req, res) {
  await handleJobsInternships(req, res)
}
