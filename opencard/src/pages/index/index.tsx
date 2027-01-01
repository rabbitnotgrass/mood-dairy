import { useRef, useState } from "react";
import { View, Text, Image } from "@tarojs/components";
import { useCardTaro } from "@tarojs/taro";
import { navigateToMiniProgram } from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import angerImg from "../../assets/moods/anger.webp";
import sadImg from "../../assets/moods/sad.webp";
import tiredImg from "../../assets/moods/tired.webp";
import calmImg from "../../assets/moods/calm.webp";
import happyImg from "../../assets/moods/happy.webp";
import excitedImg from "../../assets/moods/excited.webp";
import "./index.css";

const moods = [
  { key: "anger", name: "生气", tip: "先让这团火待一会儿。", img: angerImg },
  { key: "sad", name: "难过", tip: "不必急着开心起来。", img: sadImg },
  { key: "tired", name: "疲惫", tip: "今天已经做了很多了。", img: tiredImg },
  { key: "calm", name: "平静", tip: "这一刻，刚刚好。", img: calmImg },
  { key: "happy", name: "开心", tip: "把这份好心情装进口袋。", img: happyImg },
  { key: "excited", name: "雀跃", tip: "好想把这件事说给你听。", img: excitedImg },
] as const;

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const [mood, setMood] = useState(4);
  const current = moods[mood];

  useCardTaro((taro) => {
    taroRef.current = taro;
  });

  const openDiary = () => {
    const taro = taroRef.current;
    if (!taro) {
      return;
    }
    void navigateToMiniProgram(taro, { path: "pages/index/index" });
  };

  return (
    <View className={`widget-root mood-root mood-tone-${mood}`}>
      <View
        className="widget-body mood-body"
        __lynx_timing_flag="__lynx_timing_actual_fmp"
      >
        <View className="mood-stage">
          <Image className="mood-hero" src={current.img} mode="aspectFit" />
        </View>
        <View className="mood-copy">
          <Text className="mood-name">{current.name}</Text>
          <Text className="mood-tip">{current.tip}</Text>
        </View>
        <View className="mood-picker">
          {moods.map((item, index) => (
            <View
              key={item.key}
              className={index === mood ? "mood-option is-active" : "mood-option"}
              onClick={() => setMood(index)}
            >
              <Image className="mood-option-img" src={item.img} mode="aspectFit" />
              <Text className="mood-option-label">{item.name}</Text>
            </View>
          ))}
        </View>
      </View>
      <View className="widget-footer">
        <View className="widget-primary-cta" onClick={openDiary}>
          <Text className="widget-primary-cta-text">打开我的心情日记</Text>
        </View>
      </View>
    </View>
  );
}
