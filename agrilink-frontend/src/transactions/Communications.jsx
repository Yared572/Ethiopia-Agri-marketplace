import React,{useEffect,useState} from 'react';
import { apiRequest } from '../marketplace/apiClient.js';

export default function Communications({onClose,currentUserId,onRead}) {
  const [contacts,setContacts]=useState([]);
  const [messages,setMessages]=useState([]);
  const [recipientId,setRecipientId]=useState('');
  const [body,setBody]=useState('');
  const [query,setQuery]=useState('');
  const [error,setError]=useState('');

  async function load(markAsRead=false) {
    try {
      const contactsResult=await apiRequest(`/messages/contacts?q=${encodeURIComponent(query)}`);
      if(markAsRead) await apiRequest('/messages/read',{method:'PATCH'});
      const messagesResult=await apiRequest('/messages');
      setContacts(contactsResult);
      setMessages(messagesResult);
      if(markAsRead && onRead) await onRead();
    } catch(e) { setError(e.message); }
  }

  useEffect(()=>{load(true)},[]);

  async function send(e) {
    e.preventDefault();setError('');
    if(!recipientId||!body.trim()) return setError('Select a recipient and write a message.');
    try {
      await apiRequest('/messages',{method:'POST',body:JSON.stringify({recipientId:Number(recipientId),body:body.trim()})});
      setBody('');await load();
    } catch(e) { setError(e.message); }
  }

  async function deleteMessage(message) {
    if(!window.confirm('Delete this message from your inbox? The other person will still have their copy.')) return;
    try {
      await apiRequest(`/messages/${message.id}`,{method:'DELETE'});
      setMessages(current=>current.filter(item=>item.id!==message.id));
      if(onRead) await onRead();
    } catch(e) { setError(e.message); }
  }

  return <section className="panel">
    <div className="panel-title"><h2>Messages</h2><button onClick={onClose}>Close</button></div>
    <form onSubmit={send}>
      <label>Find people<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, email, phone or town"/><button type="button" onClick={()=>load()}>Search</button></label>
      <label>Recipient<select required value={recipientId} onChange={e=>setRecipientId(e.target.value)}><option value="">Select a contact</option>{contacts.map(c=><option key={c.id} value={c.id}>{c.name} · {c.location||c.accountType}</option>)}</select></label>
      <label>Message<textarea required maxLength="4000" value={body} onChange={e=>setBody(e.target.value)}/></label>
      <button className="btn btn-primary">Send message</button>{error&&<p role="alert">{error}</p>}
    </form>
    <h3>Recent messages</h3>
    {messages.map(message=>{
      const sentByMe=Number(message.senderId)===Number(currentUserId);
      return <article className="message-row" key={message.id}>
        <div><strong>{sentByMe?'You':message.senderName}</strong><p>{message.body}</p><small className={sentByMe&&message.read?'message-read':''}>{sentByMe?(message.read?'✓✓ Read':'✓ Sent'):(message.read?'Read':'New')}</small></div>
        <button type="button" className="message-delete" onClick={()=>deleteMessage(message)}>Delete</button>
      </article>;
    })}
  </section>;
}
