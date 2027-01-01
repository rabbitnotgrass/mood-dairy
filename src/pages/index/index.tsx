import { View, Text, Button, Textarea } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'

const moods = [
  { name: '生气', tip: '先让这团火待一会儿。', color: '#fa9583', pale: '#ffe2d8', emoji: '🔥' },
  { name: '难过', tip: '不必急着开心起来。', color: '#b99acb', pale: '#f1e5f4', emoji: '🌧️' },
  { name: '疲惫', tip: '今天已经做了很多了。', color: '#c9a98c', pale: '#f4e8dc', emoji: '☁️' },
  { name: '平静', tip: '这一刻，刚刚好。', color: '#aebd79', pale: '#edf0d9', emoji: '🌿' },
  { name: '开心', tip: '把这份好心情装进口袋。', color: '#f3bd59', pale: '#fff0cc', emoji: '☀️' },
  { name: '雀跃', tip: '好想把这件事说给你听。', color: '#f28f9d', pale: '#ffe5e8', emoji: '💗' },
]
const tags = ['工作', '学习', '家人', '朋友', '感情', '睡眠', '运动', '美食', '天气', '独处', '身体', '其他']
type Entry = { id: number; date: string; mood: number; note: string; tags: string[] }
const today = () => {
  const d = new Date()
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
const monthNow = () => today().slice(0, 7)
const shiftMonth = (value: string, delta: number) => {
  const [y, m] = value.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return ymd(d.getFullYear(), d.getMonth() + 1, 1).slice(0, 7)
}
const ymd = (y: number, m: number, d: number) => [y, String(m).padStart(2, '0'), String(d).padStart(2, '0')].join('-')
const dateLabel = (value: string) => {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
}
const readEntries = (): Entry[] => {
  try { return Taro.getStorageSync('mofu-entries') || [] } catch { return [] }
}

export default function Index() {
  const [entries, setEntries] = useState<Entry[]>(readEntries)
  const [mood, setMood] = useState(4)
  const [page, setPage] = useState<'home' | 'diary' | 'report'>('home')
  const [day, setDay] = useState(today())
  const [month, setMonth] = useState(monthNow())
  const [range, setRange] = useState(7)
  const [editor, setEditor] = useState(false)
  const [settings, setSettings] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [chosen, setChosen] = useState<string[]>([])
  const [quiet, setQuiet] = useState(false)

  const persist = (next: Entry[]) => {
    setEntries(next)
    Taro.setStorageSync('mofu-entries', next)
  }
  const openEditor = (entry?: Entry) => {
    setEditing(entry?.id ?? null)
    setMood(entry?.mood ?? mood)
    setNote(entry?.note ?? '')
    setChosen(entry?.tags ?? [])
    setEditor(true)
  }
  const save = () => {
    const entry: Entry = { id: editing ?? Date.now(), date: day, mood, note: note.trim(), tags: chosen }
    persist(editing ? entries.map(e => e.id === editing ? entry : e) : [entry, ...entries])
    setEditor(false)
    setPage('diary')
    Taro.showToast({ title: '已保存这份心情', icon: 'success' })
  }
  const cells = useMemo(() => {
    const [y, m] = month.split('-').map(Number)
    const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7
    return [...Array(offset).fill(0), ...Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => i + 1)]
  }, [month])
  const logs = entries.filter(e => e.date === day)
  const inMonth = entries.filter(e => e.date.startsWith(month))
  const recent = entries.filter(e => {
    const diff = (new Date(today() + 'T12:00:00').getTime() - new Date(e.date + 'T12:00:00').getTime()) / 86400000
    return diff >= 0 && diff < range
  })
  const exportEntries = () => Taro.setClipboardData({ data: JSON.stringify({ version: 1, entries }, null, 2), success: () => Taro.showToast({ title: '记录已复制', icon: 'success' }) })
  const moodDot = (index: number, size = 'text-2xl') => (
    <View className={`flex items-center justify-center rounded-full ${size} h-11 w-11`} style={{ backgroundColor: moods[index].pale }}>
      <Text>{moods[index].emoji}</Text>
    </View>
  )

  return (
    <View className={`flex h-screen flex-col overflow-hidden text-stone-800 ${quiet ? '' : ''}`} style={{ background: 'linear-gradient(160deg,#fffcf6 0%,#fff8ed 100%)' }}>
      <CustomNavSpace />
      <View className="flex items-center justify-between px-6 py-3">
        <Text className="text-3xl font-bold italic tracking-tight" style={{ fontFamily: 'Georgia,serif' }} onClick={() => setPage('home')}>Mofu.</Text>
        <Button className="!m-0 !h-10 !w-10 !rounded-full !bg-white/80 !p-0 !text-xl !leading-10 !text-stone-600" onClick={() => setSettings(true)}>☷</Button>
      </View>

      {page === 'home' && <View className="flex min-h-0 flex-1 flex-col items-center justify-evenly px-5 pb-4 text-center">
        <View>
          <Text className="text-xs tracking-wide text-stone-500">{dateLabel(today())} · 给心情一个柔软的角落</Text>
          <View className="mt-2"><Text className="text-2xl font-bold">此刻，心情怎么样？</Text></View>
        </View>
        <View className="flex h-56 w-56 items-center justify-center rounded-full" style={{ background: `radial-gradient(circle,${moods[mood].pale},#fff9 70%)` }} onClick={() => setMood((mood + 1) % moods.length)}>
          <Text className="text-8xl">{moods[mood].emoji}</Text>
        </View>
        <View>
          <Text className="text-2xl font-bold" style={{ color: moods[mood].color }}>{moods[mood].name}</Text>
          <View className="mt-1"><Text className="text-sm text-stone-500">{moods[mood].tip}</Text></View>
        </View>
        <View className="flex w-full flex-wrap justify-center gap-2">
          {moods.map((m, i) => <View key={m.name} className={`flex flex-col items-center rounded-2xl px-3 py-2 ${mood === i ? 'bg-white shadow-sm' : ''}`} onClick={() => setMood(i)}>
            <Text className="text-2xl">{m.emoji}</Text><Text className="mt-1 text-xs text-stone-600">{m.name}</Text>
          </View>)}
        </View>
        <Button className="!m-0 !w-full !rounded-full !bg-stone-800 !py-1 !text-base !font-semibold !text-white" onClick={() => openEditor()}>✎　记下这一刻</Button>
      </View>}

      {page === 'diary' && <View className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        <View className="flex items-center justify-between py-3"><Text className="text-2xl font-bold">心情日历</Text><Text className="text-sm font-semibold text-amber-700" onClick={() => { setDay(today()); setMonth(monthNow()) }}>回到今天</Text></View>
        <View className="rounded-3xl bg-white p-4 shadow-sm">
          <View className="mb-4 flex items-center justify-between">
            <Text className="rounded-full bg-stone-50 px-3 py-2 text-xl" onClick={() => setMonth(shiftMonth(month, -1))}>‹</Text>
            <Text className="font-semibold">{month.slice(0, 4)} 年 {Number(month.slice(5))} 月</Text>
            <Text className="rounded-full bg-stone-50 px-3 py-2 text-xl" onClick={() => setMonth(shiftMonth(month, 1))}>›</Text>
          </View>
          <View className="flex flex-row flex-wrap">
            {['一','二','三','四','五','六','日'].map(x => <View key={x} className="w-[14.28%] items-center py-2"><Text className="text-xs text-stone-400">{x}</Text></View>)}
            {cells.map((n, i) => {
              const key = n ? ymd(Number(month.slice(0,4)), Number(month.slice(5)), n) : 'blank' + i
              const found = n ? inMonth.find(e => e.date === key) : undefined
              return <View key={key} className={`w-[14.28%] items-center justify-center rounded-xl py-1 ${day === key ? 'bg-amber-50' : ''}`} onClick={() => n && setDay(key)}>
                {found ? <Text className="text-xl">{moods[found.mood].emoji}</Text> : <Text className="py-1 text-sm text-stone-600">{n || ' '}</Text>}
                {found && <Text className="text-[10px] text-stone-400">{n}</Text>}
              </View>
            })}
          </View>
        </View>
        <View className="mb-3 mt-6 flex items-center justify-between"><Text className="text-lg font-bold">{day === today() ? '今天' : dateLabel(day)} · {logs.length} 条</Text><Text className="font-semibold text-amber-700" onClick={() => openEditor()}>＋ 记一笔</Text></View>
        {logs.length ? logs.map(e => <View key={e.id} className="mb-3 flex flex-row items-center rounded-2xl bg-white p-4 shadow-sm" onClick={() => openEditor(e)}>
          {moodDot(e.mood)}
          <View className="ml-3 flex-1">
            <Text className="font-bold">{moods[e.mood].name}</Text>
            <View className="mt-1"><Text className="text-xs text-stone-400">{e.tags.join(' · ')}</Text></View>
            {e.note ? <View className="mt-2"><Text className="text-sm text-stone-600">{e.note}</Text></View> : null}
          </View><Text className="text-xs text-stone-400">编辑 ›</Text>
        </View>) : <View className="items-center rounded-2xl bg-white px-5 py-10"><Text className="text-4xl">🌱</Text><View className="mt-3"><Text className="text-center text-sm leading-6 text-stone-400">这一天还没有留下记录。{ '\n' }给今天的自己一点温柔吧。</Text></View></View>}
      </View>}

      {page === 'report' && <View className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        <View className="flex items-center justify-between py-3"><Text className="text-2xl font-bold">心情回顾</Text><View className="flex flex-row rounded-full bg-stone-100 p-1">
          {[7,30].map(n => <Text key={n} className={`rounded-full px-3 py-2 text-xs ${range === n ? 'bg-white font-bold shadow-sm' : 'text-stone-500'}`} onClick={() => setRange(n)}>近 {n} 天</Text>)}
        </View></View>
        <View className="mb-4"><Text className="text-sm text-stone-500">这段时间，你留下了 {recent.length} 条心情记录。</Text></View>
        <View className="mb-4 rounded-3xl bg-white p-4 shadow-sm"><Text className="mb-4 text-lg font-bold">心情分布</Text>
          {moods.map((m, i) => { const count = recent.filter(e => e.mood === i).length; return <View key={m.name} className="mb-3 flex flex-row items-center">
            <Text className="w-8 text-xl">{m.emoji}</Text><Text className="w-12 text-sm">{m.name}</Text><View className="mx-2 h-2 flex-1 overflow-hidden rounded-full bg-stone-100"><View className="h-full rounded-full" style={{ width: (recent.length ? count / recent.length * 100 : 0) + '%', backgroundColor: m.color }} /></View><Text className="w-10 text-right text-xs text-stone-400">{count} 次</Text>
          </View> })}
        </View>
        <View className="rounded-3xl bg-white p-4 shadow-sm"><Text className="mb-4 text-lg font-bold">常提到的事</Text><View className="flex flex-row flex-wrap gap-2">
          {tags.map(tag => { const count = recent.filter(e => e.tags.includes(tag)).length; return count ? <Text key={tag} className="rounded-full bg-stone-100 px-3 py-2 text-xs text-stone-600" onClick={() => { const e = recent.find(x => x.tags.includes(tag))!; setDay(e.date); setMonth(e.date.slice(0,7)); setPage('diary') }}>{tag} · {count}</Text> : null })}
        </View>
        {!recent.length && <View className="mt-3"><Text className="text-sm text-stone-400">开始记录后，这里会出现你的心情趋势。</Text></View>}</View>
      </View>}

      <View className="flex flex-row justify-around border-t border-stone-100 bg-white/90 px-5 pb-3 pt-2">
        {([['home','☻','此刻'],['diary','▦','日历'],['report','▥','回顾']] as const).map(([id, icon, title]) =>
          <View key={id} className={`min-w-16 items-center py-1 ${page === id ? 'text-amber-700' : 'text-stone-400'}`} onClick={() => setPage(id)}>
            <Text className="text-2xl">{icon}</Text><Text className="mt-1 text-xs">{title}</Text>
          </View>)}
      </View>

      {editor && <View className="absolute inset-0 z-20 justify-end bg-black/40" onClick={() => setEditor(false)}>
        <View className="max-h-[90%] rounded-t-3xl bg-[#fffcf6] px-5 pb-8 pt-5" onClick={e => e.stopPropagation()}>
          <View className="mb-5 flex flex-row items-center justify-between"><Text className="text-xl font-bold">{editing ? '编辑心情' : '记录心情'}</Text><Text className="text-2xl text-stone-400" onClick={() => setEditor(false)}>×</Text></View>
          <View className="mb-5 flex flex-row justify-between">
            {moods.map((m, i) => <View key={m.name} className={`items-center rounded-xl px-1 py-2 ${mood === i ? 'bg-white shadow-sm' : ''}`} onClick={() => setMood(i)}><Text className="text-2xl">{m.emoji}</Text><Text className="mt-1 text-xs">{m.name}</Text></View>)}
          </View>
          <Text className="mb-3 text-sm font-bold">和什么有关？ <Text className="font-normal text-stone-400">可多选</Text></Text>
          <View className="mb-4 flex flex-row flex-wrap gap-2">
            {tags.map(tag => <Text key={tag} className={`rounded-full px-3 py-2 text-xs ${chosen.includes(tag) ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600'}`} onClick={() => setChosen(s => s.includes(tag) ? s.filter(x => x !== tag) : [...s, tag])}>{tag}</Text>)}
          </View>
          <Textarea className="mb-4 w-full rounded-2xl bg-stone-100 p-3 text-sm" style={{ minHeight: '100px' }} value={note} maxlength={800} onInput={e => setNote(e.detail.value)} placeholder="哪一个瞬间让你有了这种感觉？" />
          <Button className="!m-0 !w-full !rounded-full !bg-stone-800 !text-white" onClick={save}>保存记录</Button>
          {editing !== null && <Text className="mt-4 text-center text-sm text-red-500" onClick={() => { persist(entries.filter(e => e.id !== editing)); setEditor(false); Taro.showToast({ title: '已删除', icon: 'success' }) }}>删除这条记录</Text>}
        </View>
      </View>}

      {settings && <View className="absolute inset-0 z-30 justify-end bg-black/40" onClick={() => setSettings(false)}>
        <View className="rounded-t-3xl bg-[#fffcf6] px-6 pb-10 pt-6" onClick={e => e.stopPropagation()}>
          <View className="mb-4 flex flex-row items-center justify-between"><Text className="text-xl font-bold">我的日记</Text><Text className="text-2xl text-stone-400" onClick={() => setSettings(false)}>×</Text></View>
          <Text className="mb-5 text-sm text-stone-500">当前共 {entries.length} 条记录。你的心情值得被好好收藏。</Text>
          <View className="flex flex-row justify-between border-b border-stone-100 py-4" onClick={exportEntries}><Text>导出记录 · 复制 JSON</Text><Text>↓</Text></View>
          <View className="flex flex-row justify-between py-4" onClick={() => setQuiet(v => !v)}><Text>减少动态效果</Text><Text>{quiet ? '✓' : '○'}</Text></View>
        </View>
      </View>}
    </View>
  )
}
