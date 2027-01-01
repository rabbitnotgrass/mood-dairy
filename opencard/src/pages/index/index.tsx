import { useMemo, useState } from "react";
import { View, Text, Textarea, ScrollView } from "@tarojs/components";
import Taro from "@tarojs/taro";
import sprite from "../../assets/moods.webp";
import "./index.css";

const moods = [
  ["生气","先让这团火待一会儿。","#fa9583","#ffe2d8","#a33321"],
  ["难过","不必急着开心起来。","#d4b4dc","#f4e6f5","#79528a"],
  ["疲惫","今天已经做了很多了。","#dcbea3","#f5e8da","#865738"],
  ["平静","这一刻，刚刚好。","#bfce89","#eff0d4","#536622"],
  ["开心","把这份好心情装进口袋。","#ffca67","#ffefc9","#95500d"],
  ["雀跃","好想把这件事说给你听。","#ff9ca8","#ffe4e4","#ae3650"],
] as const;
const tags=["工作","学习","家人","朋友","感情","睡眠","运动","美食","天气","独处","身体","其他"];
type Entry={id:number;date:string;mood:number;note:string;tags:string[]};
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const label=(d:string)=>new Date(d+"T12:00:00").toLocaleDateString("zh-CN",{month:"long",day:"numeric"});
function Fur({mood,className=""}:{mood:number;className?:string}) {
 return <View className={"fur "+className} style={{backgroundImage:"url("+sprite+")",backgroundPosition:((mood%3)*50)+"% "+(mood<3?"0%":"100%")}}/>;
}
export default function IndexPage(){
 const [mood,setMood]=useState(4),[page,setPage]=useState<"home"|"diary"|"report">("home");
 const [entries,setEntries]=useState<Entry[]>([]),[day,setDay]=useState(today()),[month,setMonth]=useState(today().slice(0,7));
 const [range,setRange]=useState(7),[editor,setEditor]=useState(false),[settings,setSettings]=useState(false);
 const [editing,setEditing]=useState<number|null>(null),[note,setNote]=useState(""),[chosen,setChosen]=useState<string[]>([]),[quiet,setQuiet]=useState(false);
 const [toast,setToast]=useState("");
 const open=(e?:Entry)=>{setEditing(e?.id??null);setMood(e?.mood??mood);setNote(e?.note??"");setChosen(e?.tags??[]);setEditor(true)};
 const save=()=>{const e={id:editing??Date.now(),date:day,mood,note:note.trim(),tags:chosen};setEntries(old=>editing?old.map(x=>x.id===editing?e:x):[e,...old]);setEditor(false);setPage("diary");setToast("已保存这份心情");setTimeout(()=>setToast(""),1600)};
 const cells=useMemo(()=>{const [y,m]=month.split("-").map(Number);return [...Array((new Date(y,m-1,1).getDay()+6)%7).fill(0),...Array.from({length:new Date(y,m,0).getDate()},(_,i)=>i+1)]},[month]);
 const inMonth=entries.filter(e=>e.date.startsWith(month)),logs=entries.filter(e=>e.date===day);
 const recent=entries.filter(e=>{const n=(new Date(today()+"T12:00:00").getTime()-new Date(e.date+"T12:00:00").getTime())/86400000;return n>=0&&n<range});
 const shiftMonth=(n:number)=>{const d=new Date(month+"-01T12:00:00");d.setMonth(d.getMonth()+n);setMonth(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"))};
 return <View className={quiet?"app quiet":"app"} style={{"--tone":moods[mood][2],"--pale":moods[mood][3],"--accent":moods[mood][4]} as React.CSSProperties}>
  <View className="ambient"/>
  <View className="app-header"><Text className="brand" onClick={()=>setPage("home")}>Mofu.</Text><Text className="round" onClick={()=>setSettings(true)}>☷</Text></View>
  {page==="home"&&<View className="home">
   <View><Text className="eyebrow">{label(today())} · 给心情一个柔软的角落</Text><Text className="home-title">此刻，心情怎么样？</Text></View>
   <View className="pet-stage" onClick={()=>setMood((mood+1)%6)}><View className="shadow"/><Fur mood={mood} className="hero-fur"/><Text className="bubble">摸摸我，换个心情吧</Text><Text className="spark">✦</Text></View>
   <View className="mood-copy"><Text className="mood-name">{moods[mood][0]}</Text><Text className="mood-desc">{moods[mood][1]}</Text></View>
   <View className="mood-picker">{moods.map((m,i)=><View key={m[0]} className={mood===i?"active":""} onClick={()=>setMood(i)}><Fur mood={i}/><Text>{m[0]}</Text></View>)}</View>
   <View className="primary write" onClick={()=>open()}>✎　记下这一刻</View>
  </View>}
  {page==="diary"&&<ScrollArea>
   <View className="section-head"><Text className="page-title">心情日历</Text><Text className="text-button" onClick={()=>{setDay(today());setMonth(today().slice(0,7))}}>回到今天</Text></View>
   <View className="card calendar"><View className="month-head"><Text className="round" onClick={()=>shiftMonth(-1)}>‹</Text><Text>{month.replace("-"," 年 ")} 月</Text><Text className="round" onClick={()=>shiftMonth(1)}>›</Text></View>
    <View className="calendar-grid">{["一","二","三","四","五","六","日"].map(x=><Text key={x}>{x}</Text>)}{cells.map((n,i)=>{const k=n?month+"-"+String(n).padStart(2,"0"):"blank"+i,found=n?inMonth.find(e=>e.date===k):undefined;return <View key={k} className={n&&day===k?"selected":""} onClick={()=>n&&setDay(k)}>{n?(found?<Fur mood={found.mood}/>:<Text>{n}</Text>):null}{n?<Text className="date-number">{n}</Text>:null}</View>})}</View>
   </View>
   <View className="section-head logs-head"><Text className="sub-title">{day===today()?"今天":label(day)} · {logs.length} 条</Text><Text className="text-button" onClick={()=>open()}>＋ 记一笔</Text></View>
   {logs.length?logs.map(e=><View className="log card" key={e.id} onClick={()=>open(e)}><Fur mood={e.mood}/><View className="log-copy"><Text className="log-title">{moods[e.mood][0]}</Text><Text className="log-tags">{e.tags.join(" · ")}</Text>{!!e.note&&<Text className="log-note">{e.note}</Text>}</View><Text className="muted">编辑 ›</Text></View>):<View className="empty card"><Fur mood={3}/><Text>这一天还没有留下记录。{"\n"}给今天的自己一点温柔吧。</Text></View>}
  </ScrollArea>}
  {page==="report"&&<ScrollArea><View className="section-head"><Text className="page-title">心情回顾</Text><View className="segmented"><Text className={range===7?"active":""} onClick={()=>setRange(7)}>近 7 天</Text><Text className={range===30?"active":""} onClick={()=>setRange(30)}>近 30 天</Text></View></View>
   <Text className="muted report-summary">这段时间，你留下了 {recent.length} 条心情记录。</Text>
   <View className="card report-card"><Text className="sub-title">心情分布</Text>{moods.map((m,i)=>{const n=recent.filter(e=>e.mood===i).length;return <View className="stat" key={m[0]}><Fur mood={i}/><Text>{m[0]}</Text><View className="bar"><View style={{width:(recent.length?n/recent.length*100:0)+"%",background:m[2]}}/></View><Text className="muted">{n} 次</Text></View>})}</View>
   <View className="card report-card"><Text className="sub-title">常提到的事</Text><View className="chips">{tags.map(t=>{const n=recent.filter(e=>e.tags.includes(t)).length;return n?<Text key={t} onClick={()=>{const e=recent.find(x=>x.tags.includes(t))!;setDay(e.date);setMonth(e.date.slice(0,7));setPage("diary")}}>{t} · {n}</Text>:null})}</View>{!recent.length&&<Text className="muted">开始记录后，这里会出现你的心情趋势。</Text>}</View>
  </ScrollArea>}
  <View className="app-nav">{[["home","☻","此刻"],["diary","▦","日历"],["report","▥","回顾"]].map(([id,ic,t])=><View key={id} className={page===id?"on":""} onClick={()=>setPage(id as "home"|"diary"|"report")}><Text>{ic}</Text><Text>{t}</Text></View>)}</View>
  {editor&&<View className="overlay" onClick={()=>setEditor(false)}><View className="sheet" onClick={e=>e.stopPropagation()}><View className="section-head"><Text className="sheet-title">{editing?"编辑心情":"记录心情"}</Text><Text className="round" onClick={()=>setEditor(false)}>×</Text></View>
   <View className="mood-picker editor-picker">{moods.map((m,i)=><View key={m[0]} className={mood===i?"active":""} onClick={()=>setMood(i)}><Fur mood={i}/><Text>{m[0]}</Text></View>)}</View>
   <Text className="editor-label">和什么有关？ <Text className="muted">可多选</Text></Text><View className="chips">{tags.map(t=><Text key={t} className={chosen.includes(t)?"chosen":""} onClick={()=>setChosen(s=>s.includes(t)?s.filter(x=>x!==t):[...s,t])}>{t}</Text>)}</View>
   <Textarea className="note-input" value={note} onInput={e=>setNote(e.detail.value)} placeholder="哪一个瞬间让你有了这种感觉？" maxlength={800}/>
   <View className="primary save" onClick={save}>保存记录</View>{editing&&<Text className="delete" onClick={()=>{setEntries(es=>es.filter(e=>e.id!==editing));setEditor(false)}}>删除这条记录</Text>}
  </View></View>}
  {settings&&<View className="overlay" onClick={()=>setSettings(false)}><View className="sheet settings" onClick={e=>e.stopPropagation()}><View className="section-head"><Text className="sheet-title">我的日记</Text><Text className="round" onClick={()=>setSettings(false)}>×</Text></View><Text className="muted settings-desc">当前共 {entries.length} 条记录。你的心情值得被好好收藏。</Text><Text className="setting-row" onClick={()=>{const data=JSON.stringify({version:1,entries},null,2);Taro.setClipboardData({data});setToast("记录 JSON 已复制")}}>导出记录 · 复制 JSON　↓</Text><Text className="setting-row" onClick={()=>setQuiet(v=>!v)}>减少动态效果　{quiet?"✓":"○"}</Text></View></View>}
  {!!toast&&<Text className="toast">{toast}</Text>}
 </View>;
}
function ScrollArea({children}:{children:React.ReactNode}){return <ScrollView className="content" scrollY>{children}</ScrollView>}
