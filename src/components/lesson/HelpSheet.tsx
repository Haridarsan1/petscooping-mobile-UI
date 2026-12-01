import React from 'react';
import { View } from 'react-native';
import { Text } from '../ScaledText';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { LessonContent } from '../../data/careContent';
import { colors, fonts } from '../../theme';
import { styles } from './styles';

/** "It's not working" sheet with the lesson's troubleshooting tips. */
export function HelpSheet({ lesson, visible, onClose }: { lesson: LessonContent; visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="That’s completely normal">
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2 }}>Most puppies need several short sessions. Pick what you’re seeing:</Text>
      {lesson.tips.map((t) => (
        <View key={t.q} style={styles.tip}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{t.q}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19.5, color: colors.text2 }}>{t.a}</Text>
        </View>
      ))}
      <Button label="Try again" variant="dark" height={52} fontSize={16} onPress={onClose} />
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, textAlign: 'center', color: colors.text3 }}>Still stuck? Your trainer can help at the next session.</Text>
    </BottomSheet>
  );
}
