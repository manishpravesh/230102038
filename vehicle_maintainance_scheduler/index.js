const { runScheduler } = require('./scheduler')
const { createLog }= require('../logging_middleware/logger')

async function main(){
  try {
    const res = await runScheduler()
    console.log('Scheduler completed. Results written to vehicle_maintainance_scheduler/results.json')
    await createLog({ stack: null, level: 'info', package: 'vehicle_maintainance_scheduler', message: 'Scheduler run completed' })
  } catch (err){
    console.error('Scheduler failed:', err)
    await createLog({ stack: err.stack, level: 'error', package: 'vehicle_maintainance_scheduler', message: String(err.message || err) })
    process.exitCode =1
  }
}

if(require.main === module) main()

module.exports = { main }
