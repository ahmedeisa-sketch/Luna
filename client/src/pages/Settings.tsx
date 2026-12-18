import { useEffect, useState } from 'react';
import { ArrowRight, Brain, Check, Eraser, Moon, Palette, RotateCcw, Save, UserRound, Volume2, VolumeX } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { loadLunaSettings, saveLunaSettings, defaultLunaSettings, type LunaSettings } from '@/lib/lunaSettings';

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-amber-400' : 'bg-blue-200'}`}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

function Section({ icon: Icon, title, description, children }: { icon: typeof UserRound; title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-white/60 bg-white/65 p-5 shadow-lg shadow-blue-100/40 backdrop-blur-xl sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 p-3 text-white shadow-md shadow-amber-200/60">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-blue-950">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-blue-700/70">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Row({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-blue-100/70 py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-blue-950">{title}</p>
        {description && <p className="mt-1 text-xs leading-relaxed text-blue-700/65">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export default function Settings() {
  const [, setLocation] = useLocation();
  const [settings, setSettings] = useState<LunaSettings>(loadLunaSettings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    document.title = 'إعدادات لونا';
  }, []);

  const update = <K extends keyof LunaSettings>(key: K, value: LunaSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    saveLunaSettings(settings);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  const resetSettings = () => {
    setSettings(defaultLunaSettings);
    saveLunaSettings(defaultLunaSettings);
    setSaved(true);
  };

  const clearData = () => {
    localStorage.removeItem('lunaUserName');
    localStorage.removeItem('lunaMessages');
    setSettings(defaultLunaSettings);
    saveLunaSettings(defaultLunaSettings);
    setSaved(true);
  };

  return (
    <main className="min-h-screen overflow-y-auto bg-gradient-to-br from-blue-50 via-white to-blue-100 px-4 py-5 text-right sm:px-6 sm:py-8" dir="rtl">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex items-center justify-between gap-4">
          <Button onClick={() => setLocation('/')} variant="ghost" className="gap-2 text-blue-900 hover:bg-blue-100">
            <ArrowRight className="h-5 w-5" /> العودة للمحادثة
          </Button>
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 overflow-hidden rounded-full bg-gradient-to-br from-amber-300 to-amber-500 shadow-lg shadow-amber-200">
              <img src="/manus-storage/1000200507_cc41a178.png" alt="لونا" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-xl font-black text-blue-950 sm:text-2xl">إعدادات لونا</h1>
              <p className="text-xs font-semibold text-amber-600">اضبطها على مزاجك</p>
            </div>
          </div>
        </header>

        <div className="grid gap-5">
          <Section icon={UserRound} title="بياناتك وطريقة الكلام" description="خلّي لونا أقرب لأسلوبك من غير رسمية زائدة ولا كلام خدمة عملاء.">
            <label className="block text-sm font-semibold text-blue-950" htmlFor="user-name">اسمك</label>
            <Input id="user-name" value={settings.userName} onChange={(event) => update('userName', event.target.value)} placeholder="اكتب اسمك هنا" className="mt-2 border-blue-200/70 bg-white/70 text-blue-950 placeholder:text-blue-300" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="rounded-2xl border border-blue-100 bg-blue-50/55 p-3 text-sm font-semibold text-blue-950">
                <span className="mb-2 block">لغة لونا</span>
                <select value={settings.language} onChange={(event) => update('language', event.target.value as LunaSettings['language'])} className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-amber-400">
                  <option value="ar-EG">العربية المصرية</option>
                  <option value="en-US">English</option>
                  <option value="auto">تلقائي حسب كلامي</option>
                </select>
              </label>
              <div className="rounded-2xl border border-blue-100 bg-blue-50/55 p-3">
                <p className="mb-2 text-sm font-semibold text-blue-950">أسلوب لونا</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => update('concise', true)} className={`flex-1 rounded-xl px-2 py-2 text-xs font-bold ${settings.concise ? 'bg-amber-400 text-white' : 'bg-white text-blue-700'}`}>مختصر</button>
                  <button type="button" onClick={() => update('concise', false)} className={`flex-1 rounded-xl px-2 py-2 text-xs font-bold ${!settings.concise ? 'bg-amber-400 text-white' : 'bg-white text-blue-700'}`}>مفصل</button>
                </div>
              </div>
            </div>
          </Section>

          <Section icon={Brain} title="شخصية وذكاء لونا" description="تحكم في درجة الإبداع والمرح وكمية التفاصيل في الردود.">
            <Row title="درجة الإبداع" description={`Temperature ${settings.temperature.toFixed(1)} — كلما زادت صارت الردود أجرأ وأكثر ابتكارًا.`}>
              <input aria-label="درجة الإبداع" type="range" min="0.2" max="1" step="0.1" value={settings.temperature} onChange={(event) => update('temperature', Number(event.target.value))} className="w-28 accent-amber-400 sm:w-40" />
            </Row>
            <Row title="خفة الدم" description="تضيف لمسات ذكية ومرحة بدون تحويل الكلام لمهرجان.">
              <Toggle checked={settings.witty} onChange={(value) => update('witty', value)} label="تفعيل خفة الدم" />
            </Row>
          </Section>

          <Section icon={Volume2} title="الصوت والاستماع" description="اختار طريقة نطق لونا وسرعة الصوت والقراءة التلقائية.">
            <Row title="تفعيل الصوت" description="إظهار زر الاستماع على ردود لونا.">
              {settings.voiceEnabled ? <Volume2 className="h-5 w-5 text-amber-500" /> : <VolumeX className="h-5 w-5 text-blue-300" />}
              <Toggle checked={settings.voiceEnabled} onChange={(value) => update('voiceEnabled', value)} label="تفعيل صوت لونا" />
            </Row>
            <Row title="قراءة الرد تلقائيًا" description="لونا تنطق ردها فور وصوله.">
              <Toggle checked={settings.autoRead} onChange={(value) => update('autoRead', value)} label="القراءة التلقائية" />
            </Row>
            <Row title="سرعة الكلام" description={`${settings.voiceRate.toFixed(2)}x`}>
              <input aria-label="سرعة الكلام" type="range" min="0.7" max="1.3" step="0.05" value={settings.voiceRate} onChange={(event) => update('voiceRate', Number(event.target.value))} className="w-28 accent-blue-500 sm:w-40" />
            </Row>
            <Row title="نبرة الصوت" description={`${settings.voicePitch.toFixed(2)} — نبرة مصرية أنثوية`}>
              <input aria-label="نبرة الصوت" type="range" min="0.8" max="1.5" step="0.05" value={settings.voicePitch} onChange={(event) => update('voicePitch', Number(event.target.value))} className="w-28 accent-blue-500 sm:w-40" />
            </Row>
          </Section>

          <Section icon={Palette} title="الشكل والخصوصية" description="تحكم في شكل التطبيق وما الذي يظل محفوظًا على جهازك.">
            <Row title="المظهر" description="اختر الشكل الهادئ أو الداكن للمحادثات الليلية.">
              <div className="flex gap-2">
                <button type="button" onClick={() => update('theme', 'light')} className={`rounded-xl px-3 py-2 text-xs font-bold ${settings.theme === 'light' ? 'bg-amber-400 text-white' : 'bg-blue-50 text-blue-700'}`}><Palette className="ml-1 inline h-4 w-4" />فاتح</button>
                <button type="button" onClick={() => update('theme', 'midnight')} className={`rounded-xl px-3 py-2 text-xs font-bold ${settings.theme === 'midnight' ? 'bg-blue-800 text-white' : 'bg-blue-50 text-blue-700'}`}><Moon className="ml-1 inline h-4 w-4" />ليلي</button>
              </div>
            </Row>
            <Row title="حفظ المحادثة" description="احتفظ بسياق الكلام على هذا الجهاز فقط.">
              <Toggle checked={settings.saveHistory} onChange={(value) => update('saveHistory', value)} label="حفظ المحادثة" />
            </Row>
          </Section>

          <section className="rounded-3xl border border-red-100 bg-red-50/55 p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-red-100 p-3 text-red-500"><Eraser className="h-5 w-5" /></div>
              <div className="flex-1">
                <h2 className="text-base font-bold text-red-900">إدارة البيانات</h2>
                <p className="mt-1 text-xs leading-relaxed text-red-700/70">امسح الاسم والإعدادات وسجل المحادثة المحلي من هذا الجهاز.</p>
                <Button onClick={clearData} variant="outline" className="mt-4 border-red-200 bg-white/70 text-red-700 hover:bg-red-100"><Eraser className="ml-2 h-4 w-4" />مسح كل البيانات</Button>
              </div>
            </div>
          </section>
        </div>

        <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/80 p-3 shadow-xl backdrop-blur-xl">
          <Button variant="ghost" onClick={resetSettings} className="gap-2 text-blue-700 hover:bg-blue-50"><RotateCcw className="h-4 w-4" />إرجاع الافتراضي</Button>
          <Button onClick={handleSave} className="gap-2 bg-gradient-to-r from-amber-400 to-amber-500 text-white shadow-lg shadow-amber-200 hover:from-amber-500 hover:to-amber-600">
            {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}{saved ? 'تم الحفظ' : 'حفظ الإعدادات'}
          </Button>
        </div>

        <footer className="py-6 text-center text-[11px] text-blue-500/70">لونا — مساعدتك الشخصية • Created by Ahmed Eisa</footer>
      </div>
    </main>
  );
}
