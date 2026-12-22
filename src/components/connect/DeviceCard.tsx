import {
  AlertTriangle,
  Battery,
  Bluetooth,
  Cpu,
  Gamepad2,
  PlugZap,
  RefreshCw,
  Trash2,
  Unplug,
  Watch,
  Wifi,
} from 'lucide-react';
import type { ConnectedDevice } from '../../types/deviceTypes';

interface DeviceCardProps {
  device: ConnectedDevice;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
  onForget: (id: string) => void;
  onSendCommand?: (id: string, cmd: string) => void;
  onRefreshBattery?: (id: string) => void;
}

function renderDeviceIcon(device: ConnectedDevice) {
  if (device.transport === 'websocket') return <Wifi className="h-5 w-5" />;
  switch (device.category) {
    case 'esp32':
      return <Cpu className="h-5 w-5" />;
    case 'wearable':
      return <Watch className="h-5 w-5" />;
    case 'emergency':
      return <AlertTriangle className="h-5 w-5" />;
    case 'switch':
      return <Gamepad2 className="h-5 w-5" />;
    default:
      return <Bluetooth className="h-5 w-5" />;
  }
}

export function DeviceCard({
  device,
  onConnect,
  onDisconnect,
  onForget,
  onSendCommand,
  onRefreshBattery,
}: DeviceCardProps) {
  const isConnected = device.status === 'connected';
  const isBusy = device.status === 'connecting' || device.status === 'reconnecting';

  const statusColor =
    device.status === 'connected'
      ? 'text-teal-700 dark:text-teal-300'
      : device.status === 'error'
        ? 'text-red-700 dark:text-red-300'
        : isBusy
          ? 'text-sky-700 dark:text-sky-300'
          : 'text-slate-600 dark:text-slate-400';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                device.isSimulated
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                  : isConnected
                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {renderDeviceIcon(device)}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                {device.name}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {device.isSimulated
                  ? 'Simulated test device'
                  : device.transport === 'ble'
                    ? 'Bluetooth Low Energy'
                    : 'Wi-Fi WebSocket'}
                <span aria-hidden="true"> · </span>
                <span className={`font-semibold capitalize ${statusColor}`}>
                  {device.status}
                </span>
              </p>
            </div>
          </div>
          {device.supportsBattery && device.batteryLevel !== null && (
            <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
              <Battery className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>{device.batteryLevel}%</span>
            </div>
          )}
        </div>

        <dl className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Last Activity</dt>
            <dd className="tabular-nums font-mono">
              {device.lastActivityAt
                ? new Date(device.lastActivityAt).toLocaleTimeString()
                : 'No activity'}
            </dd>
          </div>
          {device.endpoint && (
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Endpoint</dt>
              <dd className="truncate font-mono">{device.endpoint}</dd>
            </div>
          )}
          {device.lastEvent && (
            <div className="pt-1 text-slate-700 dark:text-slate-200">
              {device.lastEvent}
            </div>
          )}
          {device.errorMessage && (
            <div className="pt-1 text-red-700 dark:text-red-300 font-medium">
              {device.errorMessage}
            </div>
          )}
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
        {isConnected ? (
          <>
            <button
              type="button"
              onClick={() => onDisconnect(device.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Unplug className="h-3.5 w-3.5" />
              <span>Disconnect</span>
            </button>
            {device.supportsWrite && onSendCommand && (
              <button
                type="button"
                onClick={() => onSendCommand(device.id, 'ALERT:ON')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                <PlugZap className="h-3.5 w-3.5" />
                <span>Ping Indicator</span>
              </button>
            )}
            {device.supportsBattery && !device.isSimulated && onRefreshBattery && (
              <button
                type="button"
                onClick={() => onRefreshBattery(device.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Battery</span>
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onConnect(device.id)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
            <span>{isBusy ? 'Connecting...' : 'Reconnect'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onForget(device.id)}
          aria-label={`Remove ${device.name}`}
          className="ml-auto inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
