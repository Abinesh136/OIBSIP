const cron = require('node-cron');
const { checkLowStockAndNotify } = require('../services/stockMonitorService');

const state = {
  schedule: process.env.STOCK_CRON_SCHEDULE || '*/5 * * * *',
  active: false,
  lastRunAt: null,
  lastLowCount: 0,
  lastAlertCount: 0,
  runsCompleted: 0,
};

let task = null;

function startInventoryCron(io) {
  const schedule = process.env.STOCK_CRON_SCHEDULE || '*/5 * * * *';
  const validSchedule = cron.validate(schedule) ? schedule : '*/5 * * * *';
  state.schedule = validSchedule;

  if (task) {
    task.stop();
  }

  task = cron.schedule(validSchedule, async () => {
    try {
      const result = await checkLowStockAndNotify({ triggeredBy: 'cron', force: false, io });
      state.lastRunAt = result.checkedAt;
      state.lastLowCount = result.lowCount;
      state.lastAlertCount = result.alertedItems.length;
      state.runsCompleted += 1;
    } catch (err) {
      console.error('[InventoryCron] Scheduled check failed:', err.message);
    }
  });

  state.active = true;
  console.log(`[InventoryCron] Automated low-stock monitor scheduled (${validSchedule})`);
  return task;
}

function getCronStatus() {
  return { ...state };
}

function recordManualRun(result) {
  state.lastRunAt = result.checkedAt;
  state.lastLowCount = result.lowCount;
  state.lastAlertCount = result.alertedItems.length;
  state.runsCompleted += 1;
}

module.exports = { startInventoryCron, getCronStatus, recordManualRun };
