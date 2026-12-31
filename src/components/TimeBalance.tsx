import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { InstalledApp, UsageEntry } from 'waqti-usage';

type Props={usage:UsageEntry[];installedApps:InstalledApp[];focusPackage:string|null;selectedPackages:string[]};
function duration(ms:number){const m=Math.round(ms/60000);if(m<60)return `${m} мин`;const h=Math.floor(m/60),r=m%60;return r?`${h} ч ${r} мин`:`${h} ч`}
export default function TimeBalance({usage,installedApps,focusPackage,selectedPackages}:Props){
 const usageMap=useMemo(()=>new Map(usage.map(x=>[x.packageName,x.totalTimeMs])),[usage]);
 const useful=focusPackage?(usageMap.get(focusPackage)??0):0;
 const other=selectedPackages.filter(p=>p!==focusPackage).reduce((s,p)=>s+(usageMap.get(p)??0),0);
 const total=useful+other,usefulShare=total?Math.round(useful/total*100):0,otherShare=total?100-usefulShare:0;
 const focusName=focusPackage?installedApps.find(a=>a.packageName===focusPackage)?.label:null;
 if(!focusPackage||total===0)return null;
 const insight=usefulShare===otherShare?`Время распределено поровну.`:usefulShare>otherShare?`${focusName??'Важное приложение'} занимает большую часть выбранного времени.`:`На остальные приложения ушло ${duration(other-useful)} больше.`;
 return <View style={styles.card}>
  <Text style={styles.eyebrow}>БАЛАНС ВРЕМЕНИ</Text><Text style={styles.title}>Как распределилось время</Text>
  <View style={styles.numbers}>
   <View style={styles.numberBlock}><Text style={styles.number}>{usefulShare}%</Text><Text style={styles.label}>важное · {duration(useful)}</Text></View>
   <View style={styles.numberBlockRight}><Text style={styles.numberMuted}>{otherShare}%</Text><Text style={styles.label}>остальное · {duration(other)}</Text></View>
  </View>
  <View style={styles.track}><View style={[styles.useful,{width:`${usefulShare}%`}]}/><View style={[styles.other,{width:`${otherShare}%`}]}/></View>
  <View style={styles.insight}><Text style={styles.insightMark}>i</Text><Text style={styles.insightText}>{insight}</Text></View>
  <Text style={styles.note}>Waqti показывает распределение времени без оценок.</Text>
 </View>
}
const styles=StyleSheet.create({card:{backgroundColor:'#FFF',borderRadius:23,padding:17,marginBottom:20},eyebrow:{fontSize:11,fontWeight:'900',letterSpacing:1.1,color:'#7F8A83'},title:{fontSize:18,fontWeight:'900',color:'#1D2B23',marginTop:3},numbers:{flexDirection:'row',marginTop:13},numberBlock:{flex:1},numberBlockRight:{flex:1,alignItems:'flex-end'},number:{fontSize:25,fontWeight:'900',color:'#286846'},numberMuted:{fontSize:25,fontWeight:'900',color:'#637169'},label:{fontSize:11,fontWeight:'700',color:'#7F8A83',marginTop:1},track:{height:9,flexDirection:'row',borderRadius:8,overflow:'hidden',backgroundColor:'#EDF0ED',marginTop:12},useful:{height:'100%',backgroundColor:'#63A97B'},other:{height:'100%',backgroundColor:'#BCC8C0'},insight:{flexDirection:'row',alignItems:'center',backgroundColor:'#F3F6F3',borderRadius:14,padding:10,marginTop:12},insightMark:{width:23,height:23,borderRadius:12,textAlign:'center',textAlignVertical:'center',backgroundColor:'#E2ECE5',fontWeight:'900',color:'#286846',marginRight:8},insightText:{flex:1,fontSize:12,lineHeight:17,color:'#4F5E55'},note:{fontSize:10,lineHeight:14,color:'#929B95',marginTop:8}});