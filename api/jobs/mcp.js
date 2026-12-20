import { handleJobsMcp } from '../../server/jobServeApi.mjs'

export default async function handler(req, res) {
  await handleJobsMcp(req, res)
}
