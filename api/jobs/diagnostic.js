import { handleJobsDiagnostic } from '../../server/jobServeApi.mjs'

export default async function handler(req, res) {
  await handleJobsDiagnostic(req, res)
}
