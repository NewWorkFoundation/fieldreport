import { handleJobsOpenings } from '../../server/jobServeApi.mjs'

export default async function handler(req, res) {
  await handleJobsOpenings(req, res)
}
