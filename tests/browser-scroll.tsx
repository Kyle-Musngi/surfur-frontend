import '../src/index.css';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { MessageHistory } from '../src/components/Messaging/MessageHistory';
import { MessageComposer } from '../src/components/Messaging/MessageComposer/MessageComposer';
import { QuickTemplates } from '../src/components/Messaging/QuickTemplates/QuickTemplates';
import { MessageBubble } from '../src/components/Messaging/MessageBubble/MessageBubble';
import { MemoryRouter } from 'react-router-dom';
import '../src/pages/MessagesPage/MessagesPage.css';
import '../src/pages/Admin/ShelterMessages/ShelterMessages.css';
import '../src/pages/ShelterAdmin/ContactAdministrator/ContactAdministrator.css';
const tick = () => new Promise(resolve => setTimeout(resolve, 70));
let update: any;
const message = (id: number, own = false) => ({ id: String(id), conversation: 'a', content: `Browser test message ${id} `.repeat(6), sender: own ? 'me' : 'other', sender_name: own ? 'You' : 'Shelter', sender_role: own ? 'adopter' : 'shelter_admin', created_at: new Date().toISOString(), attachments: [], request_type: 'general', is_read: false, ...(own ? { local_status: 'sending' } : {}) });
function Fixture() {
 const [messages, setMessages] = useState<any[]>(Array.from({length:40}, (_,i) => message(i)));
 const [text, setText] = useState(''); const [files, setFiles] = useState<File[]>([]);
 update = { setMessages, setText, setFiles, messages };
 return <MemoryRouter><div className="messenger-shell messenger-shell--thread-open" style={{display:'flex'}}><section className="messenger-thread" style={{display:'flex',width:'100%'}}>
 <header className="messenger-thread__header">Conversation header</header>
 <MessageHistory className="messenger-messages" conversationId="a" messages={messages}>{messages.map(m => <MessageBubble key={m.id} message={m} isOwn={m.sender==='me'} />)}</MessageHistory>
 <QuickTemplates mode="adopter" onSelectTemplate={setText}/>
 <MessageComposer text={text} onTextChange={setText} files={files} onFilesChange={setFiles} sending={false} onError={()=>{}} onSend={()=>{setMessages(m=>[...m,message(Date.now(),true)]);setText('');setFiles([]);}}/>
 </section></div></MemoryRouter>;
}
async function run() {
 const results: string[] = []; const report = document.createElement('pre'); document.body.prepend(report);
 const host = document.getElementById('root')!; const root = createRoot(host);
 const assert = (ok: boolean, label: string) => { if(!ok) throw Error(label); };
 try {
 for(const width of [window.innerWidth]) for(const dark of [false,true]) {
 document.documentElement.classList.toggle('dark',dark); host.style.width=width+'px';
 flushSync(()=>root.render(<Fixture key={`${width}-${dark}`}/>)); await tick();
 const history=host.querySelector('.message-history__viewport') as HTMLElement;
 const atBottom=()=>history.scrollHeight-history.clientHeight-history.scrollTop<2;
 const winY=window.scrollY; const top=host.querySelector('header')!.getBoundingClientRect().top;
 assert(history.clientHeight>0 && atBottom(),'initial history');
 history.scrollTop=100; history.dispatchEvent(new Event('scroll',{bubbles:true})); await tick();
 flushSync(()=>update.setMessages((m:any[])=>[...m,message(100)])); await tick();
 assert(history.scrollTop===100 && !!host.querySelector('.message-history__new'),'incoming preserves reading');
 flushSync(()=>update.setMessages((m:any[])=>[...m]));await tick();assert(history.scrollTop===100,'poll');
 const height=history.scrollHeight;flushSync(()=>update.setMessages((m:any[])=>[message(-1),...m]));await tick();
 assert(Math.abs(history.scrollTop-(100+history.scrollHeight-height))<2,'older history anchor');
 (host.querySelector('.message-history__new') as HTMLButtonElement).click();await tick();assert(atBottom(),'new messages button');
 const input=host.querySelector('textarea')!;input.focus({preventScroll:true});
 const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!;
 for(const value of ['Hi','Long message '.repeat(100),'First line\nSecond line']) {setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));await tick();assert(window.scrollY===winY,'typing window position');}
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',shiftKey:true,bubbles:true,cancelable:true}));await tick();assert(update.messages.length===42,'Shift+Enter no send');
 input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await tick();assert(atBottom() && update.messages.length===43,'Enter send');
 (host.querySelector('.quick-templates__btn') as HTMLButtonElement).click();await tick();assert(input.value.length>0,'template editable');
 (host.querySelector('.msg-composer__send-btn') as HTMLButtonElement).click();await tick();assert(update.messages.length===44,'Send button');
 const fileInput=host.querySelector('input[type=file]') as HTMLInputElement;const transfer=new DataTransfer();transfer.items.add(new File(['image'],'test.png',{type:'image/png'}));fileInput.files=transfer.files;fileInput.dispatchEvent(new Event('change',{bubbles:true}));await tick();assert(!!host.querySelector('.msg-composer__chip'),'attachment selection');
 (host.querySelector('.quick-templates__label') as HTMLButtonElement).click();await tick();(host.querySelector('.quick-templates__label') as HTMLButtonElement).click();await tick();
 assert(window.scrollY===winY && host.querySelector('header')!.getBoundingClientRect().top===top,'stable surrounding page');
 results.push(`PASS ${width}px ${dark?'dark':'light'}: open, receive, reading, poll, history, typing, Enter, Shift+Enter, Send, template, attachment, collapse`);report.textContent=results.join('\n');
 }
 report.textContent+='\nBROWSER CASES PASSED'; window.parent.postMessage({results}, location.origin);
 } catch(e) {report.textContent=results.join('\n')+'\nFAIL '+e; window.parent.postMessage({error:String(e)}, location.origin);}
}
void run();
