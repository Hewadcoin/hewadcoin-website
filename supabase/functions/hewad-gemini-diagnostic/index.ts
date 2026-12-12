import "jsr:@supabase/functions-js/edge-runtime.d.ts";
Deno.serve((_req:Request)=>new Response(JSON.stringify({error:"Not found"}),{status:404,headers:{"content-type":"application/json"}}));
