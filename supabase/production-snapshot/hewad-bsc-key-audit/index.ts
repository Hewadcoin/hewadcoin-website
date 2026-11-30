import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { HDKey } from "npm:@scure/bip32@1.6.2";
import { keccak_256 } from "npm:@noble/hashes@1.8.0/sha3";
import { secp256k1 } from "npm:@noble/curves@1.9.7/secp256k1";
import { Wallet } from "npm:ethers@6.13.5";

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
function pubAddress(pub:Uint8Array){
 const raw=secp256k1.ProjectivePoint.fromHex(pub).toRawBytes(false);
 const h=keccak_256(raw.slice(1));
 return "0x"+Array.from(h.slice(-20)).map(b=>b.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST") return json({error:"POST required"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const xpub=Deno.env.get("BSC_DEPOSIT_XPUB")!, xprv=Deno.env.get("BSC_DEPOSIT_XPRV")!;
  const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const candidate=req.headers.get("x-cron-secret")||"";
  const {data:valid,error}=await admin.rpc("hwc_validate_bsc_watcher_secret",{p_candidate:candidate});
  if(error||valid!==true) return json({error:"Unauthorized"},401);
  const pubRoot=HDKey.fromExtendedKey(xpub);
  const privRoot=HDKey.fromExtendedKey(xprv);
  if(!privRoot.privateKey) throw new Error("XPRV is not a private extended key");
  const pubCanonical=pubRoot.publicExtendedKey;
  const privCanonical=privRoot.publicExtendedKey;
  const {data:rows,error:dbError}=await admin.from("bsc_deposit_addresses").select("derivation_index,address").order("derivation_index").limit(100);
  if(dbError) throw dbError;
  const checks=(rows||[]).map((row:any)=>{
   const i=Number(row.derivation_index);
   const p=pubRoot.deriveChild(i);
   const k=privRoot.deriveChild(i);
   const pubDerived=p.publicKey?pubAddress(p.publicKey):null;
   const privDerived=k.privateKey?new Wallet("0x"+Array.from(k.privateKey).map((b:number)=>b.toString(16).padStart(2,"0")).join("")).address.toLowerCase():null;
   p.wipePrivateData();k.wipePrivateData();
   return {index:i,stored_address:String(row.address||"").toLowerCase(),xpub_derived_address:pubDerived,xprv_derived_address:privDerived,xpub_matches_stored:pubDerived===String(row.address||"").toLowerCase(),xprv_matches_stored:privDerived===String(row.address||"").toLowerCase()};
  });
  pubRoot.wipePrivateData();privRoot.wipePrivateData();
  return json({ok:true,xpub_xprv_same_branch:pubCanonical===privCanonical,deposit_address_checks:checks,private_key_material_exposed:false});
 }catch(e){return json({error:e instanceof Error?e.message:"Audit failed"},500);}
});