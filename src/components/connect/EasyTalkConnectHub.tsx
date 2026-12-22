import { useState } from 'react';
import {
  Bluetooth,
  Cpu,
  Gamepad2,
  Home,
  LayoutDashboard,
  Radio,
  Search,
  Settings,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import type {
  CommunicationCard,
  ConnectSubTab,
  DeviceManagerSnapshot,
} from '../../types/deviceTypes';
import type { DeviceManager } from '../../services/deviceManager';
import { DeviceCard } from './DeviceCard';
import { BluetoothPanel, WifiPanel } from './BluetoothAndWifiPanels';
import { SmartScanningPanel, SwitchControlPanel } from './SwitchAndScanPanels';
import { EmergencyHardwarePanel, SmartHomePanel } from './SmartHomeAndEmergencyPanels';
import { SettingsAndDocsPanel } from './SettingsAndDocsPanel';

interface Props {
  snapshot: DeviceManagerSnapshot;
  manager: DeviceManager;
  cards: CommunicationCard[];
}

const SUB_TABS: { id: ConnectSubTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Device Dashboard', icon: LayoutDashboard },
  { id: 'bluetooth', label: 'Bluetooth Devices', icon: Bluetooth },
  { id: 'wifi', label: 'Wi-Fi Devices', icon: Wifi },
  { id: 'switches', label: 'Physical Switch Control', icon: Gamepad2 },
  { id: 'scanning', label: 'Smart Scanning', icon: Radio },
  { id: 'smarthome', label: 'Smart Home Control', icon: Home },
  { id: 'emergency-hw', label: 'Emergency Hardware', icon: ShieldAlert },
  { id: 'settings', label: 'Device Settings', icon: Settings },
];

export function EasyTalkConnectHub({ snapshot, manager, cards }: Props) {
  const [subTab, setSubTab] = useState<ConnectSubTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const connectedReal = snapshot.devices.filter((d) => d.status === 'connected' && !d.isSimulated);
  const connectedSim = snapshot.devices.filter((d) => d.status === 'connected' && d.isSimulated);

  const filteredDevices = snapshot.devices.filter((d) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.transport.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q)
    );
  });

  const handleQuickBlePair = async () => {
    setStatusMessage(null);
    if (!snapshot.capabilities.webBluetooth) {
      setSubTab('bluetooth');
      return;
    }
    try {
      await manager.connectBLE(false);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Bluetooth pairing cancelled.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2">
        {SUB_TABS.map(({ id, label, icon: Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Device Dashboard: Connected Assistive Devices */}
      {subTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  Connected Assistive Devices
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Real hardware status for Bluetooth Low Energy switches, ESP32 Wi-Fi controllers,
                  smart-home gateways, and emergency peripherals.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleQuickBlePair()}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 whitespace-nowrap cursor-pointer"
                >
                  <Bluetooth className="h-4 w-4" />
                  <span>Connect Device</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('wifi')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                >
                  <Wifi className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  <span>Wi-Fi Gateway</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('settings')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                  <span>Device Settings</span>
                </button>
              </div>
            </div>

            {statusMessage && (
              <p className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-900 dark:text-amber-200">
                {statusMessage}
              </p>
            )}

            {/* Honest summary row (unboxed tabular figures) */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-5 lg:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Real Devices Connected
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {connectedReal.length}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Web Bluetooth API
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                  {snapshot.capabilities.webBluetooth ? 'Available' : 'Unavailable'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Smart Scanning
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                  {snapshot.scanning.enabled
                    ? snapshot.scanning.paused
                      ? 'Paused'
                      : 'Running'
                    : 'Off'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Test Simulator
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                  {connectedSim.length > 0 ? 'Active (Dev Only)' : 'Off'}
                </p>
              </div>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search devices by name, BLE, or Wi-Fi..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Showing {filteredDevices.length} of {snapshot.devices.length} devices
            </p>
          </div>

          {/* Devices grid */}
          {filteredDevices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-10 text-center">
              <Cpu className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                No assistive hardware connected
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-300">
                Pair a Bluetooth Low Energy switch, connect to a local ESP32 Wi-Fi gateway, or use
                keyboard Smart Scanning right away with zero extra hardware.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubTab('bluetooth')}
                  className="min-h-[44px] rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
                >
                  Open Bluetooth Setup
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('scanning')}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Try Smart Scanning
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('settings')}
                  className="min-h-[44px] rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-5 text-sm font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  Dev Simulator (No Hardware)
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredDevices.map((d) => (
                <DeviceCard
                  key={d.id}
                  device={d}
                  onConnect={(id) => void manager.reconnectDevice(id).catch((e) => setStatusMessage(String(e)))}
                  onDisconnect={(id) => manager.disconnectDevice(id)}
                  onForget={(id) => void manager.forgetDevice(id)}
                  onRefreshBattery={(id) => void manager.refreshBLEBattery(id)}
                  onSendCommand={(id, cmd) =>
                    void manager.sendBLECommand(id, cmd).catch((e) => setStatusMessage(String(e)))
                  }
                />
              ))}
            </div>
          )}

          {/* Recent Activity Log */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Connection & Device Activity
            </h3>
            {snapshot.logs.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {snapshot.logs.slice(0, 8).map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <span
                        className={`font-semibold ${
                          entry.level === 'error'
                            ? 'text-red-700 dark:text-red-300'
                            : entry.level === 'warning'
                              ? 'text-amber-700 dark:text-amber-300'
                              : entry.level === 'success'
                                ? 'text-teal-700 dark:text-teal-300'
                                : 'text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {entry.source}
                      </span>
                      <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-700 dark:text-slate-200">{entry.message}</span>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {subTab === 'bluetooth' && <BluetoothPanel snapshot={snapshot} manager={manager} />}
      {subTab === 'wifi' && <WifiPanel snapshot={snapshot} manager={manager} />}
      {subTab === 'switches' && <SwitchControlPanel snapshot={snapshot} manager={manager} cards={cards} />}
      {subTab === 'scanning' && <SmartScanningPanel snapshot={snapshot} manager={manager} cards={cards} />}
      {subTab === 'smarthome' && <SmartHomePanel snapshot={snapshot} manager={manager} />}
      {subTab === 'emergency-hw' && <EmergencyHardwarePanel snapshot={snapshot} manager={manager} />}
      {subTab === 'settings' && <SettingsAndDocsPanel snapshot={snapshot} manager={manager} />}
    </div>
  );
}
