const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const wave=Buffer.alloc(44+44100*2);
wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVE',8);wave.write('fmt ',12);
wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);wave.writeUInt32LE(44100,24);
wave.writeUInt32LE(88200,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(88200,40);
(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage();
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(() => {
      window.audioTest={instances:[]};
      window.Audio=class {
        constructor(){this.currentTime=0;this.playbackRate=1;this.paused=true;this.ended=false;window.audioTest.instances.push(this);}
        play(){this.paused=false;this.onplaying?.();return Promise.resolve();}
        pause(){this.paused=true;this.onpause?.();}
      };
    });
    const question={id:'q1',difficulty:'beginner',mandarin:'你好呀'};
    const review={answer:{id:'a1',exercise_id:'q1',text:'Hello',submitted_at:'2026-11-08T12:00:00Z'},question:{...question,content:{mandarin:'你好呀',english:'Hello',pinyin:'nǐ hǎo ya'}},assessments:[{state:'completed',result:{correctness:1,feedback:'Good',suggested_translation:'Hello'}}]};
    await page.route('**/chapbackend-api/**',async route=>{
      const p=new URL(route.request().url()).pathname.replace('/chapbackend-api','');
      let value;
      if(p==='/me')value={chapp_user_id:'calibration-owner'};
      else if(p==='/login-completions')value={source_state:'ready'};
      else if(p==='/attempts')value=[];
      else if(p==='/attempts/a1')value=review;
      else if(p==='/exercises')value=question;
      else if(p==='/exercises/q1/attempts')value=review;
      else if(p.endsWith('/sound'))value={content_type:'audio/wav',audio_data:wave.toString('base64'),timings:[{character:'你',start_seconds:0,end_seconds:.3},{character:'好',start_seconds:.3,end_seconds:.6},{character:'呀',start_seconds:.6,end_seconds:1}]};
      else if(p.endsWith('/events'))value={saved:true};
      else throw Error(p);
      await route.fulfill({contentType:'application/json',body:JSON.stringify(value)});
    });
    const origin=process.env.LEARNING_TEST_ORIGIN||'http://localhost:3010';
    await page.goto(origin+'/sentences?attempt=a1');
    await page.getByRole('region',{name:'Answer review'}).waitFor();
    await page.getByText('Audio settings',{exact:true}).click();
    await page.getByText('Calibrate highlighting',{exact:true}).click();
    const delay=page.getByLabel('Highlight delay (milliseconds)',{exact:true});
    await delay.fill('-500');
    assert.equal(await page.evaluate(()=>localStorage.getItem('chapp.audio-highlight-delay-ms')),'-500');
    await page.getByRole('button',{name:'Listen',exact:true}).click();
    await page.waitForFunction(()=>window.audioTest.instances.length===1&&!window.audioTest.instances[0].paused);
    const position=async text=>page.waitForFunction(text=>document.querySelector('p[lang="zh-CN"] [data-speaking="true"]')?.textContent===text,text);
    const advance=async time=>page.evaluate(time=>{const audio=window.audioTest.instances.at(-1);audio.currentTime=time;audio.ontimeupdate?.();},time);
    await advance(.59);
    assert.equal(await page.locator('p[lang="zh-CN"] [data-speaking="true"]').count(),0,'Warm-up stays unlit even with an earlier highlight');
    await advance(.85); await position('呀'); // .85 - .6 warm-up + .5 * .8 speed = .65.
    await delay.fill('500');
    await page.waitForFunction(()=>!document.querySelector('p[lang="zh-CN"] [data-speaking="true"]'));
    await page.reload();
    await page.getByRole('region',{name:'Answer review'}).waitFor();
    await page.getByText('Audio settings',{exact:true}).click();
    await page.getByText('Calibrate highlighting',{exact:true}).click();
    assert.equal(await delay.inputValue(),'500');
    await page.getByRole('button',{name:'Reset highlight timing'}).click();
    assert.equal(await delay.inputValue(),'0');
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
    console.log('Audio calibration passed: live adjustment, playback-rate scaling, browser persistence, reset and mobile.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
