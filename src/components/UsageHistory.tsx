import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DailyUsage } from 'waqti-usage';

type Props={days:DailyUsage[];selectedPackages:string[];focusPackage:string|null;mode:'day'|'week'|'month'};
function selectedTime(day:DailyUsage,packages:Set<string>){return day.apps.reduce((sum,app)=>sum+(packages.has(app.packageName)?app.totalTimeMs:0),0)}
function shortTime(ms:number){const m=Math.round(ms/60000);if(m<60)return `${m}м`;const h=m/60;return h>=10?`${Math.round(h)}ч`:`${h.toFixed(h%1?1:0)}ч`}
function fullTime(ms:number){const m=Math.round(ms/60000),h=Math.floor(m/60),r=m%60;if(h===0)return `${m} мин`;return r?`${h} ч ${r} мин`:`${h} ч`}
function dayLabel(ms:number,month:boolean){const d=new Date(ms);if(month)return String(d.getDate());return ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'][d.getDay()]}
export default function UsageHistory({days,selectedPackages,focusPackage,mode}:Props){
 const selected=useMemo(()=>new Set([...(focusPackage?[focusPackage]:[]),...selectedPackages]),[focusPackage,selectedPackages]);
 const points=useMemo(()=>days.map(day=>({day,total:selectedTime(day,selected)})),[days,selected]);
 const nonEmpty=points.filter(p=>p.total>0),max=Math.max(1,...points.map(p=>p.total));
 const average=nonEmpty.length?nonEmpty.reduce((s,p)=>s+p.total,0)/nonEmpty.length:0;
 const peak=nonEmpty.reduce<{day:DailyUsage;total:number}|null>((best,p)=>!best||p.total>best.total?p:best,null);
 const visible=mode==='month'?points.filter((_,i)=>i%3===0||i===points.length-1):points;
 if(mode==='day'||points.length===0)return null;
 return <View style={styles.card}>
  <View style={styles.header}><View><Text style={styles.eyebrow}>ИСТОРИЯ</Text><Text style={styles.title}>{mode==='week'?'Последние 7 дней':'Последние 30 дней'}</Text></View><View style={styles.average}><Text style={styles.averageLabel}>СРЕДНЕЕ</Text><Text style={styles.averageValue}>{fullTime(average)}</Text></View></View>
  <View style={styles.chart}>{visible.map(({day,total})=>{const height=total===0?3:Math.max(7,Math.round(total/max*70)),isToday=day===points.at(-1)?.day,isPeak=peak?.day===day;return <View key={day.startTimeMs} style={styles.column}><View style={styles.barArea}><View style={[styles.bar,isPeak&&styles.barPeak,isToday&&styles.barToday,{height}]}/></View><Text style={[styles.day,isToday&&styles.dayToday]}>{dayLabel(day.startTimeMs,mode==='month')}</Text></View>})}</View>
  <View style={styles.footer}><Text style={styles.footerLabel}>Самый активный день</Text><Text style={styles.footerValue}>{peak?`${new Date(peak.day.startTimeMs).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})} · ${shortTime(peak.total)}`:'нет данных'}</Text></View>
 </View>
}
const styles=StyleSheet.create({card:{backgroundColor:'#FFF',borderRadius:22,padding:16,marginBottom:20},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#8A948D'},title:{fontSize:17,fontWeight:'900',color:'#1D2B23',marginTop:2},average:{alignItems:'flex-end'},averageLabel:{fontSize:8,fontWeight:'900',color:'#9AA29D'},averageValue:{fontSize:14,fontWeight:'900',color:'#286846',marginTop:1},chart:{height:102,flexDirection:'row',alignItems:'flex-end',marginTop:12},column:{flex:1,alignItems:'center',height:'100%'},barArea:{height:75,justifyContent:'flex-end',alignItems:'center'},bar:{width:11,maxWidth:'70%',borderRadius:6,backgroundColor:'#C8D2CB'},barPeak:{backgroundColor:'#8DB99B'},barToday:{backgroundColor:'#3E8D5A'},day:{fontSize:9,color:'#8B948E',marginTop:5},dayToday:{fontWeight:'900',color:'#286846'},footer:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderTopWidth:1,borderTopColor:'#F0F2F0',paddingTop:10,marginTop:4},footerLabel:{fontSize:10,color:'#8A948D'},footerValue:{fontSize:11,fontWeight:'900',color:'#405047'}});