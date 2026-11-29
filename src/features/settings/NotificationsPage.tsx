import { Bell, Check } from 'lucide-react';
import { useApp } from '../../app/providers';

export default function NotificationsPage() {
  const { notifications, readNotification } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="space-y-1 border-b border-white/8 pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Notifications</h1>
        <p className="text-sm text-[#A1A1AA]">
          Account security alerts, premiere dispatches, and system updates.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="py-16 text-center space-y-2 bg-[#121216] border border-white/8 rounded-2xl">
          <Bell className="w-8 h-8 text-[#71717A] mx-auto" />
          <p className="font-display text-lg font-medium text-white">No notifications</p>
          <p className="text-sm text-[#A1A1AA]">You are completely up to date.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 rounded-xl border flex items-start justify-between gap-4 ${
                n.read
                  ? 'bg-[#121216]/60 border-white/6 text-[#A1A1AA]'
                  : 'bg-[#121216] border-white/15 text-white'
              }`}
            >
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-[#D4AF37]">{n.category}</p>
                <h2 className="font-display font-semibold text-base">{n.title}</h2>
                <p className="text-sm text-[#D4D4D8] leading-relaxed">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => readNotification(n.id)}
                  className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5" /> Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
