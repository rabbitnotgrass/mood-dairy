import { View, Text, Image } from '@tarojs/components'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import Taro from '@tarojs/taro'
import { useMemo, useRef, useState } from 'react'
import { CustomNavSpace } from '@/components/custom-nav-space'
import angerImg from '@/assets/moods/anger.webp'
import sadImg from '@/assets/moods/sad.webp'
import tiredImg from '@/assets/moods/tired.webp'
import calmImg from '@/assets/moods/calm.webp'
import happyImg from '@/assets/moods/happy.webp'
import excitedImg from '@/assets/moods/excited.webp'

const moods = [
  { name: '生气', tip: '先让这团火待一会儿。', color: '#fa9583', pale: '#ffe2d8', img: angerImg },
  { name: '难过', tip: '不必急着开心起来。', color: '#d4b4dc', pale: '#f4e6f5', img: sadImg },
  { name: '疲惫', tip: '今天已经做了很多了。', color: '#dcbea3', pale: '#f5e8da', img: tiredImg },
  { name: '平静', tip: '这一刻，刚刚好。', color: '#bfce89', pale: '#eff0d4', img: calmImg },
  { name: '开心', tip: '把这份好心情装进口袋。', color: '#ffca67', pale: '#ffefc9', img: happyImg },
  { name: '雀跃', tip: '好想把这件事说给你听。', color: '#ff9ca8', pale: '#ffe4e4', img: excitedImg },
]
const tags = ['工作', '学习', '家人', '朋友', '感情', '睡眠', '运动', '美食', '天气', '独处', '身体', '其他']
type Entry = { id: number; date: string; mood: number; energy: number; tags: string[] }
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
  try {
    const old = Taro.getStorageSync('mofu-entries') || []
    const clean = old.map(({ note, ...entry }: any) => ({ ...entry, energy: entry.energy ?? 100 }))
    if (old.some((entry: any) => 'note' in entry || entry.energy == null)) Taro.setStorageSync('mofu-entries', clean)
    return clean
  } catch { return [] }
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
  const [energy, setEnergy] = useState(100)
  const energyRect = useRef<{ left: number; width: number } | null>(null)
  const [chosen, setChosen] = useState<string[]>([])
  const [quiet, setQuiet] = useState(false)

  const persist = (next: Entry[]) => {
    setEntries(next)
    Taro.setStorageSync('mofu-entries', next)
  }
  const openEditor = (entry?: Entry) => {
    setEditing(entry?.id ?? null)
    setMood(entry?.mood ?? mood)
    setEnergy(entry?.energy ?? 100)
    setChosen(entry?.tags ?? [])
    setEditor(true)
  }
  const save = () => {
    const entry: Entry = { id: editing ?? Date.now(), date: day, mood, energy, tags: chosen }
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
  const exportEntries = () => Taro.setClipboardData({ data: JSON.stringify({ version: 2, entries }, null, 2), success: () => Taro.showToast({ title: '记录已复制', icon: 'success' }) })
  const moveEnergy = (x: number) => { const r = energyRect.current; if (r) setEnergy(Math.max(0, Math.min(100, Math.round((x - r.left) / r.width * 100)))) }
  const energyInfo = energy >= 80 ? ['⚡', '能量满满', '#55b978'] : energy >= 55 ? ['🌤️', '状态不错', '#78b9a1'] : energy >= 30 ? ['🌥️', '有点疲惫', '#e2ad58'] : ['🪫', '需要充电', '#df8178']
  const moodDot = (index: number) => (
    <View className="flex h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: moods[index].pale }}>
      <Image className="h-8 w-8" src={moods[index].img} mode="aspectFit" />
    </View>
  )

  return (
    <View className={`relative flex h-screen flex-col overflow-hidden text-stone-800 ${quiet ? 'quiet' : ''}`} style={{ background: 'linear-gradient(160deg,#fffcf6 0%,#fff8ed 100%)' }}>
      <CustomNavSpace />
      <View className="flex items-center justify-between px-6 py-3">
        <Text className="text-3xl font-bold italic tracking-tight" style={{ fontFamily: 'Georgia,serif' }} onClick={() => setPage('home')}>Bipu.</Text>
        <Button className="!m-0 !h-10 !w-10 !rounded-full !bg-white/80 !p-0 !text-xl !leading-10 !text-stone-600" onClick={() => setSettings(true)}>☷</Button>
      </View>

      <View className="flex flex-row items-center justify-center gap-2 px-6 pb-2">
        {([['home','此刻'],['diary','日历'],['report','回顾']] as const).map(([id, title]) => (
          <View key={id} className={`rounded-full px-4 py-2 ${page === id ? 'bg-stone-800 text-white' : 'bg-white/70 text-stone-500'}`} onClick={() => setPage(id)}>
            <Text className="text-sm font-semibold">{title}</Text>
          </View>
        ))}
      </View>

      {page === 'home' && <View className="flex min-h-0 flex-1 flex-col items-center justify-evenly px-5 pb-4 text-center">
        <View>
          <Text className="text-xs tracking-wide text-stone-500">{dateLabel(today())} · 给心情一个柔软的角落</Text>
          <View className="mt-2"><Text className="text-2xl font-bold">此刻，心情怎么样？</Text></View>
        </View>
        <View className="flex h-56 w-56 items-center justify-center rounded-full" style={{ background: `radial-gradient(circle,${moods[mood].pale},#fff9 70%)` }} onClick={() => setMood((mood + 1) % moods.length)}>
          <Image className="h-40 w-40" src={moods[mood].img} mode="aspectFit" />
        </View>
        <View>
          <Text className="text-2xl font-bold" style={{ color: moods[mood].color }}>{moods[mood].name}</Text>
          <View className="mt-1"><Text className="text-sm text-stone-500">{moods[mood].tip}</Text></View>
        </View>
        <View className="flex w-full flex-row justify-between">
          {moods.map((m, i) => <View key={m.name} className={`flex flex-1 flex-col items-center rounded-2xl py-2 ${mood === i ? 'bg-white shadow-sm' : ''}`} onClick={() => setMood(i)}>
            <Image className="h-8 w-8" src={m.img} mode="aspectFit" /><Text className="mt-1 text-xs text-stone-600">{m.name}</Text>
          </View>)}
        </View>
        <Button className="!m-0 !w-full !rounded-full !bg-stone-800 !py-1 !text-base !font-semibold !text-white" onClick={() => openEditor()}>✎ 记下这一刻</Button>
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
                {found ? <Image className="h-7 w-7" src={moods[found.mood].img} mode="aspectFit" /> : <Text className="py-1 text-sm text-stone-600">{n || ' '}</Text>}
                {found ? <Text className="text-xs text-stone-400">{n}</Text> : null}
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
            <View className="mt-2"><Text className="text-sm text-stone-500">能量电量 · {e.energy ?? 100}%</Text></View>
          </View><Text className="text-xs text-stone-400">编辑 ›</Text>
        </View>) : <View className="items-center rounded-2xl bg-white px-5 py-10"><Image className="h-16 w-16" src={moods[3].img} mode="aspectFit" /><View className="mt-3"><Text className="text-center text-sm leading-6 text-stone-400">这一天还没有留下记录。{ '\n' }给今天的自己一点温柔吧。</Text></View></View>}
      </View>}

      {page === 'report' && <View className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        <View className="flex items-center justify-between py-3"><Text className="text-2xl font-bold">心情回顾</Text><View className="flex flex-row rounded-full bg-stone-100 p-1">
          {[7,30].map(n => <Text key={n} className={`rounded-full px-3 py-2 text-xs ${range === n ? 'bg-white font-bold shadow-sm' : 'text-stone-500'}`} onClick={() => setRange(n)}>近 {n} 天</Text>)}
        </View></View>
        <View className="mb-4"><Text className="text-sm text-stone-500">这段时间，你留下了 {recent.length} 条心情记录。</Text></View>
        <View className="mb-4 rounded-3xl bg-white p-4 shadow-sm"><Text className="mb-4 text-lg font-bold">心情分布</Text>
          {moods.map((m, i) => { const count = recent.filter(e => e.mood === i).length; return <View key={m.name} className="mb-3 flex flex-row items-center">
            <Image className="h-7 w-7" src={m.img} mode="aspectFit" /><Text className="ml-1 w-12 text-sm">{m.name}</Text><View className="mx-2 h-2 flex-1 overflow-hidden rounded-full bg-stone-100"><View className="h-full rounded-full" style={{ width: (recent.length ? count / recent.length * 100 : 0) + '%', backgroundColor: m.color }} /></View><Text className="w-10 text-right text-xs text-stone-400">{count} 次</Text>
          </View> })}
        </View>
        <View className="rounded-3xl bg-white p-4 shadow-sm"><Text className="mb-4 text-lg font-bold">常提到的事</Text><View className="flex flex-row flex-wrap gap-2">
          {tags.map(tag => { const count = recent.filter(e => e.tags.includes(tag)).length; return count ? <Text key={tag} className="rounded-full bg-stone-100 px-3 py-2 text-xs text-stone-600" onClick={() => { const e = recent.find(x => x.tags.includes(tag))!; setDay(e.date); setMonth(e.date.slice(0,7)); setPage('diary') }}>{tag} · {count}</Text> : null })}
        </View>
        {!recent.length ? <View className="mt-3"><Text className="text-sm text-stone-400">开始记录后，这里会出现你的心情趋势。</Text></View> : null}</View>
      </View>}

      {editor ? <View className="fixed inset-0 z-20 flex flex-col justify-end bg-black/40" onClick={() => setEditor(false)}>
        <View className="max-h-[90%] overflow-y-auto rounded-t-3xl bg-[#fffcf6] px-5 pb-8 pt-5" onClick={e => e.stopPropagation()}>
          <View className="mb-5 flex flex-row items-center justify-between"><Text className="text-xl font-bold">{editing ? '编辑心情' : '记录心情'}</Text><Text className="text-2xl text-stone-400" onClick={() => setEditor(false)}>×</Text></View>
          <View className="mb-5 flex flex-row justify-between">
            {moods.map((m, i) => <View key={m.name} className={`flex flex-1 flex-col items-center rounded-xl py-2 ${mood === i ? 'bg-white shadow-sm' : ''}`} onClick={() => setMood(i)}><Image className="h-8 w-8" src={m.img} mode="aspectFit" /><Text className="mt-1 text-xs">{m.name}</Text></View>)}
          </View>
          <Text className="mb-3 text-sm font-bold">和什么有关？ <Text className="font-normal text-stone-400">可多选</Text></Text>
          <View className="mb-4 flex flex-row flex-wrap gap-2">
            {tags.map(tag => <Text key={tag} className={`rounded-full px-3 py-2 text-xs ${chosen.includes(tag) ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600'}`} onClick={() => setChosen(s => s.includes(tag) ? s.filter(x => x !== tag) : [...s, tag])}>{tag}</Text>)}
          </View>
          <View className="mb-5 rounded-3xl bg-white p-4 shadow-sm">
            <View className="mb-2 flex flex-row items-center justify-between"><Text className="text-sm font-bold">今天的能量还剩多少？</Text><Text className="text-2xl font-bold" style={{ color: energyInfo[2] }}>{energy}%</Text></View>
            <View id="energy-battery" className="relative mb-3 h-14 rounded-2xl border-[3px] border-stone-200 bg-stone-50 p-1" style={{ touchAction: 'none' }}
              onTouchStart={e => { const x = e.touches[0]?.clientX ?? e.touches[0]?.pageX ?? 0; Taro.createSelectorQuery().select('#energy-battery').boundingClientRect(rect => { if (rect) { energyRect.current = { left: rect.left, width: rect.width }; moveEnergy(x) } }).exec() }}
              onTouchMove={e => { const t = e.touches[0]; if (t) moveEnergy(t.clientX ?? t.pageX) }}
              onTouchEnd={() => { energyRect.current = null }}>
              <View className="h-full overflow-hidden rounded-xl bg-stone-100"><View className="h-full rounded-xl" style={{ width: `${energy}%`, background: energy >= 80 ? 'linear-gradient(90deg,#a8df72,#55c88b)' : energy >= 55 ? 'linear-gradient(90deg,#a9d9b7,#69bda5)' : energy >= 30 ? 'linear-gradient(90deg,#f4d18a,#e7a34c)' : 'linear-gradient(90deg,#f1aaa0,#df777b)', transition: 'width 80ms linear' }} /></View>
            </View>
            <View className="mb-3 flex flex-row justify-between"><Text className="text-xs text-stone-400">需要充电</Text><Text className="text-xs text-stone-400">能量满格</Text></View>
            <View className="flex flex-row items-center"><Text className="mr-2 text-xl">{energyInfo[0]}</Text><Text className="text-sm font-semibold" style={{ color: energyInfo[2] }}>{energyInfo[1]}</Text></View>
            <View className="mt-3 flex flex-row justify-between">{[100,70,35,10].map((v,i) => <Text key={v} className="rounded-full bg-stone-100 px-3 py-2 text-xs text-stone-600" onClick={() => setEnergy(v)}>{['满格','不错','偏低','耗尽'][i]}</Text>)}</View>
          </View>
          <Button className="!m-0 !w-full !rounded-full !bg-stone-800 !text-white" onClick={save}>保存记录</Button>
          {editing !== null ? <Text className="mt-4 text-center text-sm text-red-500" onClick={() => { persist(entries.filter(e => e.id !== editing)); setEditor(false); Taro.showToast({ title: '已删除', icon: 'success' }) }}>删除这条记录</Text> : null}
        </View>
      </View> : null}

      {settings ? <View className="fixed inset-0 z-30 flex flex-col justify-end bg-black/40" onClick={() => setSettings(false)}>
        <View className="max-h-[90%] overflow-y-auto rounded-t-3xl bg-[#fffcf6] px-6 pb-10 pt-6" onClick={e => e.stopPropagation()}>
          <View className="mb-4 flex flex-row items-center justify-between"><Text className="text-xl font-bold">我的日记</Text><Text className="text-2xl text-stone-400" onClick={() => setSettings(false)}>×</Text></View>
          <Text className="mb-5 text-sm text-stone-500">当前共 {entries.length} 条记录。你的心情值得被好好收藏。</Text>
          <View className="flex flex-row justify-between border-b border-stone-100 py-4" onClick={exportEntries}><Text>导出记录 · 复制 JSON</Text><Text>↓</Text></View>
          <View className="flex flex-row justify-between py-4" onClick={() => setQuiet(v => !v)}><Text>减少动态效果</Text><Text>{quiet ? '✓' : '○'}</Text></View>
        </View>
      </View> : null}
    </View>
  )
}
