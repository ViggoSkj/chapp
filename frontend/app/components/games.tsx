"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useCachedAudio } from "./use-cached-audio";
import { usePathname } from "next/navigation";
import { useAccount } from "./account";
import { ExploreText, useLearningPage, useLearningSupport } from "./learning-support";
import { api } from "../lib/api";
import s from "../(classic)/grammar/grammar.module.css";

const games = [
  ["story","reading","Order a mini-story"], ["roles","reading","Who did what?"], ["proof","reading","Find the evidence"],
  ["rewrite","writing","Change one fact"], ["combine","writing","Combine two thoughts"], ["repair","writing","Repair a mistake"],
  ["voice","listening","Follow a voice message"], ["cue","listening","Catch the small word"], ["predict","listening","Predict and check"]
];
type Lesson = {pattern:string; title:string; reading:string; question:string; choices:string[]; correct:number; explanation:string; situation:string; model:string};
type Exercise = {id:string; lesson:Lesson; sequence?:string[]; previous_answer?:string};
type Review = {pattern:string; skill:string; due:number; correct:boolean};
const pick = <T,>(items:T[]) => items[Math.floor(Math.random()*items.length)];
function history(key:string):Review[] {
  try { return (JSON.parse(localStorage.getItem(key) || "[]") as Review[]).filter(x=>x && typeof x.due==="number"); } catch { return []; }
}
export function Games({skill}:{skill:string}) {
  const {learner,state} = useAccount();
  return learner ? <Session key={learner.chapp_user_id+skill} skill={skill} storage={"chapp.game-review.v1."+learner.chapp_user_id}/> :
    state==="loading" ? <p>Loading account…</p> : <Link href="/login">Sign in to play</Link>;
}
function Session({skill,storage}:{skill:string;storage:string}) {
  const pool=games.filter(g=>skill==="random" || g[1]===skill);
  const [active,setActive]=useState<{game:string[]; exercise:Exercise}|null>(null);
  const [busy,setBusy]=useState(false), [error,setError]=useState("");
  const lock=useRef(false), bag=useRef<string[]>([]);
  async function start(selected?:string[],review=false) {
    if(lock.current) return;
    lock.current=true; setBusy(true); setError("");
    try {
      const {lessons}=await api<{lessons:Lesson[]}>("/grammar/lessons");
      const prior=history(storage);
      const due=prior.filter(x=>x.due<=Date.now()).sort((a,b)=>a.due-b.due)[0];
      let game=selected;
      if(!game) {
        const candidates=pool.filter(g=>!bag.current.includes(g[0]));
        if(!candidates.length) bag.current=[];
        game=pick(candidates.length?candidates:pool);
      }
      const target=review ? due ?? prior[0] : !selected ? due : undefined;
      if(target && skill==="random") {
        const preferred=pool.filter(g=>target.correct ? g[1]!==target.skill : g[1]===target.skill);
        game=pick(preferred.filter(g=>!bag.current.includes(g[0])).length ? preferred.filter(g=>!bag.current.includes(g[0])) : preferred);
      }
      const pattern=target?.pattern ?? (review && prior.length ? prior[0].pattern : pick(lessons).pattern);
      const exercise=await api<Exercise>("/grammar/generate",{pattern,mode:game[0]});
      setActive({game,exercise}); bag.current.push(game[0]);
    } catch { setError("Could not generate this round. Try again."); }
    finally {lock.current=false;setBusy(false);}
  }
  return <section className={s.course}><header className="page-heading"><h1>{skill==="random"?"Random learning":skill[0].toUpperCase()+skill.slice(1)+" games"}</h1></header>
    {active ? <Round key={active.exercise.id} {...active} next={()=>start(skill==="random"?undefined:active.game)} menu={()=>setActive(null)} busy={busy} save={correct=>{
      const pattern=active.exercise.lesson.pattern;
      const records=history(storage).filter(r=>r.pattern!==pattern);
      const entry={pattern,skill:active.game[1],correct,due:Date.now()+(correct?3:1)*86400000};
      try {localStorage.setItem(storage,JSON.stringify([entry,...records]));} catch {setError("Review progress could not be saved on this device.");}
    }}/> : <div className={s.card}><h2>{skill==="random"?"Mix reading, writing and listening":"Choose a game"}</h2>
      <div className={s.actions}><button className="button primary" disabled={busy} onClick={()=>start()}>Start a mixed round</button>
      <button className="button secondary" disabled={busy} onClick={()=>start(undefined,true)}>Cross-skill pattern review</button></div>
      {pool.map(g=><button key={g[0]} disabled={busy} className="button secondary" onClick={()=>start(g)}>{g[2]}</button>)}</div>}
    {busy && <p role="status">Generating a fresh round…</p>}{error && <p role="alert">{error}</p>}</section>;
}

function Round({game,exercise,busy,next,menu,save}:{game:string[];exercise:Exercise;busy:boolean;next:()=>void;menu:()=>void;save:(ok:boolean)=>void}) {
  const {lesson:l,sequence}=exercise, [id,skill,title]=game;
  const writing=skill==="writing", listening=skill==="listening", prediction=id==="predict";
  const [answer,setAnswer]=useState(""), [steps,setSteps]=useState<string[]>([]), [result,setResult]=useState("");
  const [guess,setGuess]=useState(""), [continued,setContinued]=useState(false), [heard,setHeard]=useState(false);
  const [checking,setChecking]=useState(false), [error,setError]=useState("");
  const locked=useRef(false), {action}=useLearningSupport();
  const sound=useCachedAudio(exercise.id);
  const prompt=writing?l.situation:l.question;
  useLearningPage({page:usePathname(),key:exercise.id,mode:id,revealed:!!result,content:[
    {language:"en",text:prompt}, ...(!listening&&!writing || result?[{language:"zh",text:writing?l.model:l.reading}]:[]),
    ...(result?[{language:"en",text:result},{language:writing?"zh":"en",text:answer || steps.join(" → ")}]:[])]});
  function play(full:boolean) {
    void sound.play("/grammar/sound", {exercise_id:exercise.id, opening:!full}, 1, () => {
      if(full) setHeard(true);
      action("Played voice message");
    });
  }
  async function check() {
    if(locked.current)return; locked.current=true;setChecking(true);setError("");
    try {
      let ok:boolean,feedback:string;
      if(writing){
        const {grade}=await api<{grade:{pattern_correct:boolean;feedback:string}}>("/grammar/check",{exercise_id:exercise.id,answer:answer.trim(),hinted:id==="repair"||id==="rewrite"});
        if(typeof grade?.pattern_correct!=="boolean"||!grade.feedback?.trim()) throw new Error("Incomplete grade");
        ok=grade.pattern_correct;feedback=grade.feedback;
      }else{
        ok=sequence?steps.every((v,i)=>sequence[i]===v):answer===l.choices[l.correct];
        feedback=(sequence?sequence.join(" → "):l.choices[l.correct])+" · "+l.explanation;
      }
      setResult((ok?"Correct. ":"Review this one. ")+feedback); save(ok);action("Checked "+title);
    }catch{locked.current=false;setError("Could not check your reply. Please retry.");}
    finally{setChecking(false);}
  }
  return <article className={s.card}><div className={s.trail}>{skill} · {l.title}</div><h2>{title}</h2>
    {listening && <button className="button secondary" onClick={()=>play(!prediction||continued)}>Play {prediction&&!continued?"opening":"message"}</button>}
    {prediction&&!continued ? <><label>Your prediction<input value={guess} onChange={e=>setGuess(e.target.value)}/></label><button disabled={!guess.trim()} onClick={()=>{setContinued(true);play(true);}}>Hear the outcome</button></> :
    <>{(!listening&&!writing || listening&&result) && <div className={s.example}><p lang="zh"><ExploreText text={l.reading} enabled={!!result}/></p></div>}
    <p>{prompt}</p>{exercise.previous_answer&&<p>Your earlier reply: {exercise.previous_answer}</p>}
    {writing && <p>Only your use of the target grammar counts.</p>}
    {writing?<textarea aria-label="Mandarin reply" maxLength={2000} disabled={!!result||checking} rows={3} value={answer} onChange={e=>setAnswer(e.target.value)}/>:
      <div className={s.actions}>{l.choices.map(option=><button className="button secondary" key={option} aria-pressed={sequence?steps.includes(option):answer===option} disabled={!!result||!!sequence&&steps.includes(option)||listening&&!heard} onClick={()=>sequence?setSteps([...steps,option]):setAnswer(option)}>{option}</button>)}</div>}
    {!writing && <p aria-live="polite">{sequence?steps.join(" → "):answer}</p>}
    {sequence&&!result&&<button onClick={()=>setSteps([])}>Reset order</button>}
    {!result&&<button className="button primary" disabled={checking||(sequence?steps.length!==sequence.length:!answer.trim())} onClick={check}>Check answer</button>}</>}
    {result&&<><p role="status"><ExploreText text={result} enabled/></p>{writing&&<div className={s.example}><p lang="zh"><ExploreText text={l.model} enabled/></p></div>}<button className="button primary" disabled={busy} onClick={next}>Next round</button></>}
    <button className="button secondary" disabled={busy||checking} onClick={menu}>Game menu</button>{error&&<p role="alert">{error}</p>}{sound.error&&<p role="alert">{sound.error}</p>}</article>;
}
