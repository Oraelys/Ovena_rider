import { registerRootComponent } from "expo";
import App from "./App";

registerRootComponent(App);

import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

const messaging = getMessaging();


setBackgroundMessageHandler(messaging, async remoteMessage => {
  // Runs in background and quit (Headless JS on Android; silent background launch on iOS).
  // Do not update React UI/state here. Network requests and local storage are fine.
  console.log('Message handled in the background!', remoteMessage);
});


/* adb uninstall com.itspriestlybassey.ovenariders */
