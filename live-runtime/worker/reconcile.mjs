// A date alone never proves that the permanent pipeline included a match.
export function reconcile(previous, permanent){
 if(!previous)return {status:'no_previous',cleanupEligible:false,differences:[]};
 if(permanent.date<=previous.baselineDate)return {status:'waiting_permanent',cleanupEligible:false,differences:[]};
 const proof=new Set(permanent.matches||[]),differences=[];
 if(!previous.applied.length)return {status:'nothing_to_compare',cleanupEligible:false,differences:[]};
 for(const m of previous.applied){
  if(!m.fingerprint||!proof.has(m.fingerprint))differences.push({fixtureId:m.id,reason:'match_not_in_permanent'});
 }
 // Require exactly matching comparison cutoff, not a later unrelated rating.
 if(previous.through!==permanent.date)differences.push({reason:'different_cutoff',live:previous.through,permanent:permanent.date});
 const ratings=new Map(permanent.rows.map(r=>[r[6],r[2]]));
 for(const row of previous.rows){
  const final=ratings.get(row[6]);
  if(final===undefined||Math.round(row[2]*10)!==Math.round(final*10))differences.push({teamId:row[6],temporary:row[2],permanent:final??null,reason:'rating_mismatch'});
 }
 return {status:differences.length?'review_required':'verified',cleanupEligible:!differences.length,differences};
}
