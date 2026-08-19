// 景月镇医院篇 - 音频模块
// 使用Web Audio API动态生成音效，无需外部音频文件

var HospitalAudio = (function(){
  var ctx = null;
  var initialized = false;
  var heartbeatInterval = null;
  var ambientOsc = null;
  var ambientGain = null;

  function init(){
    if(initialized) return;
    try{
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      initialized = true;
    }catch(e){
      console.log('Web Audio not supported');
    }
  }

  // 播放单个音调
  function beep(frequency, duration, type, volume){
    if(!ctx) init();
    if(!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume || 0.3, ctx.currentTime + 0.01);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  // 摩斯密码：短音滴
  function dot(){
    beep(800, 0.12, 'sine', 0.25);
  }

  // 摩斯密码：长音嗒
  function dash(){
    beep(800, 0.36, 'sine', 0.25);
  }

  // 播放摩斯密码字符串（.和-）
  function playMorse(code, callback){
    if(!ctx) init();
    if(!ctx){ if(callback) callback(); return; }
    var chars = code.split('');
    var i = 0;
    function next(){
      if(i >= chars.length){
        if(callback) setTimeout(callback, 500);
        return;
      }
      var c = chars[i];
      if(c === '.'){
        dot();
        setTimeout(next, 220);
      } else if(c === '-'){
        dash();
        setTimeout(next, 460);
      } else if(c === ' '){
        setTimeout(next, 400);
      } else if(c === '/'){
        setTimeout(next, 700);
      } else {
        setTimeout(next, 100);
      }
      i++;
    }
    next();
  }

  // 数字转摩斯密码
  var morseNumbers = {
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-',
    '5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'
  };

  function numberToMorse(num){
    var str = String(num);
    var result = [];
    for(var i=0;i<str.length;i++){
      if(morseNumbers[str[i]]){
        result.push(morseNumbers[str[i]]);
      }
    }
    return result.join(' ');
  }

  // 播放数字的摩斯密码（如74）
  function playNumberMorse(num, callback){
    var code = numberToMorse(num);
    playMorse(code, callback);
  }

  // 心跳声
  function heartbeat(){
    if(!ctx) init();
    if(!ctx) return;
    // 第一声咚
    beep(60, 0.15, 'sine', 0.4);
    // 第二声哒（延迟）
    setTimeout(function(){
      beep(50, 0.12, 'sine', 0.3);
    }, 200);
  }

  // 开始持续心跳
  function startHeartbeat(bpm){
    stopHeartbeat();
    bpm = bpm || 72;
    var interval = 60000 / bpm;
    heartbeat();
    heartbeatInterval = setInterval(heartbeat, interval);
  }

  // 停止心跳
  function stopHeartbeat(){
    if(heartbeatInterval){
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
  }

  // 环境氛围音（低频嗡鸣）
  function startAmbient(freq, volume){
    if(!ctx) init();
    if(!ctx) return;
    stopAmbient();
    freq = freq || 50;
    volume = volume || 0.08;
    ambientOsc = ctx.createOscillator();
    ambientGain = ctx.createGain();
    ambientOsc.type = 'sine';
    ambientOsc.frequency.value = freq;
    ambientGain.gain.setValueAtTime(0, ctx.currentTime);
    ambientGain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 2);
    ambientOsc.connect(ambientGain);
    ambientGain.connect(ctx.destination);
    ambientOsc.start();
  }

  function stopAmbient(){
    if(ambientOsc){
      try{
        ambientGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        setTimeout(function(){
          try{ ambientOsc.stop(); }catch(e){}
          ambientOsc = null;
        }, 600);
      }catch(e){
        ambientOsc = null;
      }
    }
  }

  // 跳转提示音（温和低频，无尖叫）
  function jumpscareSound(){
    if(!ctx) init();
    if(!ctx) return;
    // 温和的低频提示音
    var osc2 = ctx.createOscillator();
    var gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(120, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.5);
    gain2.gain.setValueAtTime(0, ctx.currentTime);
    gain2.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.05);
    gain2.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start();
    osc2.stop(ctx.currentTime + 0.6);
  }

  // 打字机音效
  function typeSound(){
    beep(1200, 0.03, 'square', 0.08);
  }

  // 滴滴声（错误提示）
  function errorSound(){
    beep(300, 0.15, 'square', 0.2);
    setTimeout(function(){ beep(250, 0.2, 'square', 0.2); }, 150);
  }

  // 成功提示音
  function successSound(){
    beep(523, 0.1, 'sine', 0.2);
    setTimeout(function(){ beep(659, 0.1, 'sine', 0.2); }, 100);
    setTimeout(function(){ beep(784, 0.15, 'sine', 0.2); }, 200);
  }

  // 呼吸声（模拟）
  function breathe(){
    if(!ctx) init();
    if(!ctx) return;
    var noise = ctx.createBufferSource();
    var buffer = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for(var i=0;i<data.length;i++){
      data[i] = (Math.random()*2-1) * Math.sin(Math.PI * i / data.length) * 0.3;
    }
    noise.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    var gain = ctx.createGain();
    gain.gain.value = 0.15;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  // 停止所有音频
  function stopAll(){
    stopHeartbeat();
    stopAmbient();
  }

  // 用户交互后初始化（解决浏览器自动播放限制）
  function unlock(){
    if(!ctx) init();
    if(ctx && ctx.state === 'suspended'){
      ctx.resume();
    }
  }

  return {
    init: init,
    unlock: unlock,
    beep: beep,
    playMorse: playMorse,
    playNumberMorse: playNumberMorse,
    numberToMorse: numberToMorse,
    heartbeat: heartbeat,
    startHeartbeat: startHeartbeat,
    stopHeartbeat: stopHeartbeat,
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    jumpscareSound: jumpscareSound,
    typeSound: typeSound,
    errorSound: errorSound,
    successSound: successSound,
    breathe: breathe,
    stopAll: stopAll
  };
})();

// 页面加载后，首次点击/按键时解锁音频
document.addEventListener('click', function(){ HospitalAudio.unlock(); }, {once:false});
document.addEventListener('keydown', function(){ HospitalAudio.unlock(); }, {once:false});
document.addEventListener('touchstart', function(){ HospitalAudio.unlock(); }, {once:false});