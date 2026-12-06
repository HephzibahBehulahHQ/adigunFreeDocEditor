/** Browser-public Google identifiers only. Never return credentials, account state or tokens. */
export default {
 async fetch(request,env){
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  const publicValue=name=>typeof env[name]==='string'&&env[name].trim().length<=1024?env[name].trim():'';
  const clientId=publicValue('GOOGLE_DRIVE_CLIENT_ID'),apiKey=publicValue('GOOGLE_DRIVE_API_KEY'),appId=publicValue('GOOGLE_DRIVE_APP_ID');
  const body=JSON.stringify({drive:{status:clientId?'configured':'not-configured',clientId,apiKey,appId,pickerConfigured:!!(clientId&&apiKey&&appId),scope:'https://www.googleapis.com/auth/drive.file'}});
  return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }
};
