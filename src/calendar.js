export function eventDetails(wording){
  const begins=new Date(wording.start)
  const local=options=>new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',...options}).format(begins)
  const date=local({month:'long',day:'numeric',year:'numeric'})
  const day=local({weekday:'long'})
  const time=local({hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s+/g,' ')
  const venue=wording.venue+', '+(wording.address||wording.city)
  const title=wording.name+'’s '+wording.event
  return {begins,title,venue,day,date,time}
}

const stamp=value=>value.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')
const escapeText=value=>value.replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n')
function fold(line){
  const encoder=new TextEncoder()
  let result='',width=0
  for(const ch of line){
    const bytes=encoder.encode(ch).length
    if(width+bytes>75){result+='\r\n ';width=1}
    result+=ch
    width+=bytes
  }
  return result
}

// Explicit UTC start keeps the file accurate in calendar apps outside India.
// Only a start time was supplied, so don't invent a finish time.
export function calendar(wording){
  const {begins,title,venue,day,date,time}=eventDetails(wording)
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Villa Invitation//Birthday//EN','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:birthday-'+stamp(begins)+'@villa-invitation.local',
    'DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(begins),
    'SUMMARY:'+escapeText(title),'LOCATION:'+escapeText(venue),
    'DESCRIPTION:'+escapeText(day+', '+date+' at '+time+' IST'),
    'END:VEVENT','END:VCALENDAR',''
  ].map(fold).join('\r\n')
}
