import { useEffect, useState } from 'react';
import { Bell, Globe, Moon, Monitor, Palette, Sun, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTheme } from '@/context/ThemeContext';
import { useAppToast } from '@/hooks/use-app-toast';

const TIMEZONES = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London',
  'Europe/Paris', 'Asia/Tokyo', 'Asia/Kolkata', 'Australia/Sydney',
];

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'hi', label: 'हिन्दी' },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const toast = useAppToast();
  const [notifications, setNotifications] = useState({
    email: true,
    reminders: true,
    weekly: false,
  });
  const [timezone, setTimezone] = useState('UTC');
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    const saved = localStorage.getItem('taskflow-settings');
    if (saved) {
      try {
        const s = JSON.parse(saved);
        setNotifications(s.notifications ?? notifications);
        setTimezone(s.timezone ?? 'UTC');
        setLanguage(s.language ?? 'en');
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = (next: typeof notifications, tz: string, lang: string) => {
    localStorage.setItem('taskflow-settings', JSON.stringify({ notifications: next, timezone: tz, language: lang }));
    toast.success('Settings saved');
  };

  const onNotif = (key: keyof typeof notifications, value: boolean) => {
    const next = { ...notifications, [key]: value };
    setNotifications(next);
    persist(next, timezone, language);
  };

  const onTimezone = (v: string) => { setTimezone(v); persist(notifications, v, language); };
  const onLanguage = (v: string) => { setLanguage(v); persist(notifications, timezone, v); };

  const themeOptions = [
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
    { value: 'system' as const, label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Customize TaskFlow to your preferences.</p>
      </div>

      <Card className="glass p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <Palette className="h-4 w-4" /> Appearance
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {themeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setTheme(opt.value)}
              className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition ${
                theme === opt.value ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
              }`}
            >
              <opt.icon className="h-6 w-6" />
              <span className="text-sm font-medium">{opt.label}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="glass p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <Bell className="h-4 w-4" /> Notifications
        </h2>
        <div className="space-y-4">
          <Row label="Email notifications" description="Receive task updates by email">
            <Switch checked={notifications.email} onCheckedChange={(v) => onNotif('email', v)} />
          </Row>
          <Row label="Task reminders" description="Get reminded before tasks are due">
            <Switch checked={notifications.reminders} onCheckedChange={(v) => onNotif('reminders', v)} />
          </Row>
          <Row label="Weekly summary" description="A digest of your week every Monday">
            <Switch checked={notifications.weekly} onCheckedChange={(v) => onNotif('weekly', v)} />
          </Row>
        </div>
      </Card>

      <Card className="glass p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <Globe className="h-4 w-4" /> Localization
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Clock className="h-3 w-3" /> Timezone</Label>
            <Select value={timezone} onValueChange={onTimezone}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz.replace(/_/g, ' ')}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Language</Label>
            <Select value={language} onValueChange={onLanguage}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Row({ label, description, children }: { label: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
