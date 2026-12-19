import {calendar,eventDetails} from './calendar.js'
export const wording=JSON.parse(document.getElementById('birthday').textContent)
export const {begins,title,venue,day,date,time}=eventDetails(wording)
document.title=title
export const recipient=(wording.whatsapp||'').replace(/\D/g,'')

export function secondsLeft(now=Date.now()){
  return Math.max(0,Math.ceil((begins.getTime()-now)/1000))
}

export async function saveDate(){
  const data=new Blob([calendar(wording)],{type:'text/calendar;charset=utf-8'})
  const fileName='Birthday-'+wording.start.slice(0,10)+'.ics'
  // Desktop browsers can block downloads initiated by a local HTML file.
  // Let the guest pick a destination directly when that feature is available.
  if(location.protocol==='file:' && typeof window.showSaveFilePicker==='function'){
    try{
      const handle=await window.showSaveFilePicker({
        suggestedName:fileName,
        types:[{description:'Calendar invitation',accept:{'text/calendar':['.ics']}}]
      })
      const writer=await handle.createWritable()
      await writer.write(data)
      await writer.close()
      return
    }catch(error){
      if(error.name==='AbortError')return
    }
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(data)
  link.download=fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
export function whatsAppURL({guest,email,reply,note}){
  const message=[
    'RSVP for '+title,day+', '+date+' · '+time+' IST',venue,'',
    'Guest: '+guest.trim(),'Attendance: '+reply,
    ...(email.trim()?['Email: '+email.trim()]:[]),
    ...(note.trim()?['',note.trim()]:[])
  ].join('\n')
  return 'https://wa.me/'+recipient+'?text='+encodeURIComponent(message)
}
