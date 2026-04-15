import { Video } from 'lucide-react';
import styles from './LoadingScreen.module.css';

export default function LoadingScreen() {
  return (
    <div className={styles.screen}>
      <div className={styles.inner}>
        <div className={styles.iconWrap}>
          <Video size={28} />
        </div>
        <p className={styles.label}>VideoVault</p>
        <div className={styles.dots}>
          <span /><span /><span />
        </div>
      </div>
    </div>
  );
}
