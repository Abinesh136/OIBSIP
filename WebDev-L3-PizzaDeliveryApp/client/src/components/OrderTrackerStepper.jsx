import React from 'react';
import { ClipboardCheck, Flame, Bike, CheckCircle2 } from 'lucide-react';

const STAGES = [
  { key: 'Order Received', label: 'Order Received', Icon: ClipboardCheck },
  { key: 'In Kitchen', label: 'In Kitchen', Icon: Flame },
  { key: 'Sent to Delivery', label: 'Sent to Delivery', Icon: Bike },
];

function stageIndex(status) {
  if (status === 'Delivered') return 3;
  const idx = STAGES.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function OrderTrackerStepper({ status }) {
  const currentIdx = stageIndex(status);

  return (
    <div>
      <div className="tracker-bar">
        {STAGES.map(({ key, label, Icon }, idx) => {
          const isDone = currentIdx > idx;
          const isCurrent = currentIdx === idx;
          const cls = isDone ? 'done' : isCurrent ? 'current' : '';
          return (
            <div key={key} className={`tracker-step ${cls}`}>
              {isDone ? <CheckCircle2 size={18} /> : <Icon size={18} />}
              <div>
                <div style={{ fontSize: '0.84rem' }}>{label}</div>
                <div style={{ fontSize: '0.72rem', opacity: 0.78, fontWeight: 500 }}>
                  {isDone ? 'Completed' : isCurrent ? 'In Progress' : 'Upcoming'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {status === 'Delivered' && (
        <div
          className="badge badge-basil"
          style={{ marginTop: 10, padding: '6px 12px', fontSize: '0.8rem' }}
        >
          <CheckCircle2 size={15} />
          Delivered! Enjoy your wood-fired pizza.
        </div>
      )}
    </div>
  );
}
