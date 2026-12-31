import React, { useState } from 'react';
import { Modal, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  visible: boolean;
  hasUsageAccess: boolean;
  onFinish: () => void | Promise<void>;
  onRequestUsageAccess: () => void;
};

const steps = [
  { eyebrow:'ДОБРО ПОЖАЛОВАТЬ', mark:'و', title:'Ваше время — в ваших руках', text:'Waqti помогает увидеть, куда действительно уходит ваше время, без лишнего шума и сложных отчётов.' },
  { eyebrow:'ВАШИ ПРИОРИТЕТЫ', mark:'✓', title:'Вы решаете, что важно', text:'Выберите важные для себя приложения и те, за которыми хотите следить. Waqti покажет их время и понятное сравнение.' },
  { eyebrow:'КОНФИДЕНЦИАЛЬНОСТЬ', mark:'◉', title:'Данные остаются на телефоне', text:'Для подсчёта времени Android требует системный доступ к статистике использования. Waqti не читает сообщения, фотографии или содержимое приложений.' },
];

export default function WelcomeFlow({ visible, hasUsageAccess, onFinish, onRequestUsageAccess }: Props) {
  const [step,setStep]=useState(0);
  const current=steps[step],last=step===steps.length-1;
  async function next(){
    if(!last){setStep(value=>value+1);return;}
    if(!hasUsageAccess){onRequestUsageAccess();return;}
    await onFinish();
  }
  return <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={()=>{}}>
    <SafeAreaView style={styles.safe}><View style={styles.page}>
      <View style={styles.top}><Text style={styles.brand}>Waqti</Text><Text style={styles.brandSub}>وقتي · моё время</Text></View>
      <View style={styles.content}>
        <View style={styles.mark}><Text style={styles.markText}>{current.mark}</Text></View><Text style={styles.eyebrow}>{current.eyebrow}</Text><Text style={styles.title}>{current.title}</Text><Text style={styles.text}>{current.text}</Text>
        {last&&<View style={styles.privacyCard}><Text style={styles.privacyTitle}>Что увидит Waqti</Text><Text style={styles.privacyLine}>✓ название приложения</Text><Text style={styles.privacyLine}>✓ длительность использования</Text><Text style={styles.privacyMuted}>Не видит сообщения, фото и содержимое экрана.</Text></View>}
      </View>
      <View style={styles.bottom}><View style={styles.dots}>{steps.map((_,index)=><View key={index} style={[styles.dot,index===step&&styles.dotActive]}/>)}</View><TouchableOpacity style={styles.button} onPress={()=>void next()} activeOpacity={.82}><Text style={styles.buttonText}>{last?(hasUsageAccess?'Продолжить в Waqti':'Разрешить доступ'):'Продолжить'}</Text></TouchableOpacity><Text style={styles.note}>{last?(hasUsageAccess?'Доступ получен. Waqti готов к работе.':'После включения доступа вернитесь в Waqti'):`${step+1} из ${steps.length}`}</Text></View>
    </View></SafeAreaView>
  </Modal>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:'#F4F6F2'},page:{flex:1,paddingHorizontal:24,paddingTop:16,paddingBottom:22},top:{alignItems:'center'},brand:{fontSize:28,fontWeight:'900',color:'#14251B'},brandSub:{marginTop:2,fontSize:13,color:'#78827B'},content:{flex:1,justifyContent:'center',alignItems:'center'},mark:{width:82,height:82,borderRadius:27,backgroundColor:'#173F2C',alignItems:'center',justifyContent:'center',marginBottom:28},markText:{color:'#FFF',fontSize:38,fontWeight:'900'},eyebrow:{fontSize:11,letterSpacing:1.4,fontWeight:'900',color:'#6F8978',marginBottom:10},title:{maxWidth:330,textAlign:'center',fontSize:30,lineHeight:35,fontWeight:'900',color:'#17261D'},text:{maxWidth:340,marginTop:15,textAlign:'center',fontSize:16,lineHeight:24,color:'#667269'},privacyCard:{width:'100%',marginTop:24,padding:18,borderRadius:22,backgroundColor:'#FFF'},privacyTitle:{fontSize:15,fontWeight:'900',color:'#1D2B23',marginBottom:9},privacyLine:{fontSize:14,lineHeight:22,color:'#35654A',fontWeight:'700'},privacyMuted:{fontSize:12,lineHeight:18,color:'#87918A',marginTop:7},bottom:{alignItems:'center'},dots:{flexDirection:'row',gap:7,marginBottom:18},dot:{width:7,height:7,borderRadius:4,backgroundColor:'#D4DAD5'},dotActive:{width:22,backgroundColor:'#2C6B49'},button:{width:'100%',minHeight:54,borderRadius:18,backgroundColor:'#173F2C',alignItems:'center',justifyContent:'center'},buttonText:{color:'#FFF',fontSize:16,fontWeight:'900'},note:{minHeight:18,marginTop:10,fontSize:11,color:'#929B95',textAlign:'center'}});