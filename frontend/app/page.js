"use client";

import {useState, useEffect} from "react";
import {House, Video, CalendarDays, Plus, Settings, Link2, X, History, Search} from "lucide-react";
import {api, format, copy, invite} from "./api";
import Room from "./Room";

function Clock() {
  const [now,set] = useState(null);
  useEffect(()=>{
    const tick = ()=>set(new Date());
    tick();
    const timer = setInterval(tick,1000);
    return ()=>clearInterval(timer);
  },[]);
  return <div className="clock"><strong>{now?.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})}</strong>
    {now?.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</div>;
}

export default function Home(){
  const [items,setItems] = useState([]);
  const [dialog,show] = useState("");
  const [room,enter] = useState(null);
  const [notice,tell] = useState("");
  const [query,search] = useState("");
  const [tab,select] = useState("Home");
  const [busy,wait] = useState(false);
  const [code,setCode] = useState("");

  useEffect(()=>{
    const id = new URLSearchParams(location.search).get("join");
    if(!id) return;
    const timer=setTimeout(()=>{setCode(id);show("Join Meeting");},0);
    return ()=>clearTimeout(timer);
  },[]);
  useEffect(()=>{
    if(room) return;
    const refresh = ()=>api("/meetings").then(setItems).catch(()=>tell("Cannot load meetings. Check the API connection."));
    refresh();
    const timer = setInterval(refresh,15000);
    return ()=>clearInterval(timer);
  },[room]);
  useEffect(()=>{
    if(!notice) return;
    const timer=setTimeout(()=>tell(""),4000);
    return ()=>clearTimeout(timer);
  },[notice]);

  function open(title,id=""){setCode(id);show(title);tell("");}
  function close(){show(""); history.replaceState(null,"","/");}
  async function submit(event){
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    wait(true);
    try{
      if(dialog==="Schedule Meeting"){
        fields.scheduled_at=new Date(fields.scheduled_at).toISOString();
        const meeting=await api("/meetings",fields);
        setItems(await api("/meetings"));
        open("Meeting Scheduled",meeting.code);
      }else{
        let id=code.trim().replace(/\s/g,"");
        if(id.includes("://")) id=new URL(id).searchParams.get("join");
        if(dialog==="Join Meeting" && !/^\d{11}$/.test(id)) throw Error("Enter an 11-digit meeting ID or invitation link");
        if(!fields.name.trim()) throw Error("Enter your name");
        const meeting=dialog==="New Meeting" ? await api("/instant",{}) : await api("/meetings/"+id);
        close();
        history.replaceState(null,"",invite(meeting.code));
        enter({...meeting,name:fields.name.trim()});
      }
    }catch(error){tell(error.message);}
    finally{wait(false);}
  }
  if(room) return <Room room={room} leave={message=>{close();enter(null);tell(message);}}/>;

  const filtered=items.filter(m=>(m.title+m.code).toLowerCase().includes(query.toLowerCase().replace(/(\d) +/g,"$1")));
  const groups=[
    ["Upcoming meetings",filtered.filter(m=>m.status==="scheduled"),CalendarDays],
    ["Recent meetings",filtered.filter(m=>m.status!=="scheduled").reverse(),History]
  ];
  return <>
    <header><b>zoom <span>Workplace</span></b>
      <label className="search"><Search size={17}/><input aria-label="Search meetings" placeholder="Search meetings" value={query} onChange={e=>search(e.target.value)}/></label>
      <button aria-label="Settings" onClick={()=>open("Settings")}><Settings/></button>
      <button className="avatar" title="Tiya" onClick={()=>open("Profile")}>T</button>
    </header>
    <div className="shell"><nav>{[["Home",House],["Meetings",Video],["Calendar",CalendarDays]].map(([label,Icon])=>
      <button key={label} className={tab===label?"selected":""} onClick={()=>select(label)}><Icon/>{label}</button>)}</nav>
    <main className={tab==="Home"?"home":""}>
      {tab==="Home" && <section className="actions">
        <h1>Welcome, Tiya</h1>
        <div>{[["New Meeting",Video],["Join Meeting",Plus],["Schedule Meeting",CalendarDays]].map(([title,Icon])=>
          <button key={title} onClick={()=>open(title)}><i><Icon size={34} fill={title==="New Meeting"?"white":"none"}/></i>{title}</button>)}</div>
      </section>}
      <section className="agenda">{tab==="Home"?<Clock/>:<h1>{tab}</h1>}
        {groups.map(([title,rows,Icon],index)=>tab==="Calendar" && index ? null :
          <article key={title}><h3><Icon size={18}/>{title}</h3>
            {!rows.length && <p>No {title.toLowerCase()}</p>}
            {rows.map(m=><div className="row" key={m.code}>
              <div><small>{new Date(m.time).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})} · {m.duration} min</small>
              <h4>{m.title}</h4>{m.description && <p>{m.description}</p>}<small>Meeting ID: {format(m.code)}</small></div>
              {["active","scheduled"].includes(m.status)?<>
                <button title="Copy invitation" onClick={async()=>tell(await copy(m.code))}><Link2 size={18}/></button>
                <button className="outline" onClick={()=>open("Join Meeting",m.code)}>{m.status==="scheduled"?"Start":"Join"}</button>
              </>:<small>Ended</small>}
            </div>)}
          </article>)}
      </section>
    </main></div>
    {dialog && <div className="overlay"><form role="dialog" aria-label={dialog} onSubmit={submit}>
      <button type="button" aria-label="Close" className="close" onClick={close}><X size={19}/></button><h2>{dialog}</h2>
      {dialog==="Profile"?<p>Tiya · Default account</p>:dialog==="Settings"?<p>Camera and microphone start off. Use the meeting toolbar to enable them.</p>:
      dialog==="Meeting Scheduled"?<><p>Meeting ID: {format(code)}</p><input readOnly value={invite(code)}/><button type="button" className="primary" onClick={async()=>tell(await copy(code))}>Copy invitation</button></>:
      <>{dialog==="Schedule Meeting"?<>
        <label>Topic<input name="title" required maxLength={200} placeholder="Meeting title"/></label>
        <label>Description<textarea name="description" maxLength={3000}/></label>
        <label>Start (local time)<input required name="scheduled_at" type="datetime-local"/></label>
        <label>Duration in minutes<input required name="duration_minutes" type="number" min="1" max="1440" defaultValue="30"/></label>
      </>:<>
        {dialog==="Join Meeting"&&<label>Meeting ID or invite link<input required value={code} onChange={e=>setCode(e.target.value)}/></label>}
        <label>Your name<input required name="name" defaultValue="Tiya" maxLength={100}/></label>
        <p>Microphone and camera will be off when you join.</p>
      </>}
      <button className="primary" disabled={busy}>{busy?"Please wait…":dialog==="New Meeting"?"Start meeting":dialog==="Join Meeting"?"Join":"Schedule"}</button></>}
    </form></div>}
    {notice && <output>{notice}</output>}
  </>;
}
