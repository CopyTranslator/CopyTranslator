<template>
  <div style="height: 100vh;">
    <v-app style="height: 100%;" v-bind:style="appStyle">
      <v-app-bar app color="primary" dark dense :height="titlebarHeight">
        <v-spacer style="height: 100%;">
          <div class="dragableDiv"></div>
        </v-spacer>
        <ActionButton
          icon="mdi-close"
          left_click="close|settings"
          :onContrast="false"
        ></ActionButton
      ></v-app-bar>
      <div
        class="setting"
        :style="settingStyle"
        @contextmenu="openMenu('snapshotManage')"
      >
        <v-tabs v-model="tab" vertical class="mytab">
          <v-tab href="#translation">{{ trans["translate"] }}</v-tab>
          <v-tab href="#appearance">{{ trans["appearance"] }}</v-tab>
          <v-tab href="#switches">{{ trans["switches"] }}</v-tab>
          <v-tab href="#translatorManager">{{
            trans["translatorManagement"] || "翻译器管理"
          }}</v-tab>
          <v-tab href="#ocrConfig">{{ trans["ocrConfig"] || "OCR" }}</v-tab>
          <v-tab href="#customTranslators">{{ trans["customTranslators"] }}</v-tab>
          <v-tab href="#askAI">Ask AI</v-tab>
          <v-tab href="#networkProxy">{{ trans["networkProxy"] || "网络代理" }}</v-tab>
          <v-tab href="#listenClipboardConfig">{{
            trans["listenClipboardConfig"]
          }}</v-tab>
          <v-tab href="#dragCopyConfig">{{ trans["dragCopyConfig"] }}</v-tab>
          <v-tab href="#snapshotManage">{{ trans["snapshotManage"] }}</v-tab>
          <v-tab href="#actionButtons">{{ trans["actionButtons"] }}</v-tab>
          <v-tab>{{ trans["other"] }}</v-tab>
          <v-tab>{{ trans["about"] }}</v-tab>
          <v-tab-item value="translation">
            <Options optionType="translation"></Options>
          </v-tab-item>
          <v-tab-item value="appearance">
            <Options optionType="appearance"></Options>
          </v-tab-item>
          <v-tab-item value="switches">
            <Switches :cates="['basic', 'advance']"></Switches>
          </v-tab-item>
          <v-tab-item value="translatorManager">
            <TranslatorManager></TranslatorManager>
          </v-tab-item>
          <v-tab-item value="ocrConfig">
            <OcrConfig></OcrConfig>
          </v-tab-item>
          <v-tab-item value="customTranslators">
            <CustomTranslatorManager></CustomTranslatorManager>
          </v-tab-item>
          <v-tab-item value="askAI">
            <v-card flat><v-card-title>Ask AI</v-card-title><v-card-text>
              <v-switch :input-value="config.askAiEnabled" :label="trans.askAiEnabled"
                @change="set('askAiEnabled', !!$event)" />
              <p>{{ trans.askAiHint }}</p>
              <v-select :value="config.askAiEffort" :items="efforts" :label="trans.askAiEffort"
                @change="set('askAiEffort', $event)" outlined dense />
            </v-card-text></v-card>
          </v-tab-item>
          <v-tab-item value="networkProxy">
            <NetworkProxy></NetworkProxy>
          </v-tab-item>
          <v-tab-item value="listenClipboardConfig">
            <BlackWhiteConfig optionName="listenClipboard"></BlackWhiteConfig>
          </v-tab-item>
          <v-tab-item value="dragCopyConfig">
            <BlackWhiteConfig optionName="dragCopy"></BlackWhiteConfig>
          </v-tab-item>
          <v-tab-item value="snapshotManage">
            <Options
              optionType="snapshotManage"
              :restoreButton="false"
            ></Options>
          </v-tab-item>
          <v-tab-item value="actionButtons">
            <ActionButtonConfig></ActionButtonConfig>
          </v-tab-item>
          <v-tab-item>
            <Options optionType="other" :restoreButton="false"></Options>
          </v-tab-item>
          <v-tab-item>
            <About></About>
          </v-tab-item>
        </v-tabs>
      </div>
    </v-app>
  </div>
</template>

<script lang="ts">
import "@/css/shared-styles.css";
import Options from "./Options.vue";
import Switches from "./Switches.vue";
import BlackWhiteConfig from "./BlackWhiteConfig.vue";
import About from "./About.vue";
import { Component, Mixins } from "vue-property-decorator";
import CustomTranslatorManager from "@/components/CustomTranslatorManager.vue";
import BaseView from "@/components/BaseView.vue";
import ActionButton from "@/components/ActionButton.vue";
import ActionButtonConfig from "@/components/ActionButtonConfig.vue";
import TranslatorManager from "./TranslatorManager.vue";
import OcrConfig from "./OcrConfig.vue";
import NetworkProxy from "./NetworkProxy.vue";
import bus from "@/common/event-bus";
import { reasoningEfforts } from "@/common/translate/ask-ai";

@Component({
  components: {
    Options,
    Switches,
    BlackWhiteConfig,
    About,
    CustomTranslatorManager,
    ActionButton,
    ActionButtonConfig,
    TranslatorManager,
    OcrConfig,
    NetworkProxy
  },
})
export default class Settings extends BaseView {
  efforts = reasoningEfforts;
  set tab(val) {
    this.$router.replace({ query: { ...this.$route.query, ...{ tab: val } } });
  }

  get tab() {
    return this.$route.query.tab || "translation";
  }

  get trans() {
    return this.$store.getters.locale;
  }

  get settingStyle() {
    return { "padding-top": `${this.titlebarHeightVal + 5}px` };
  }

  mounted() {
    bus.gon("setSettingTab", (tab: string) => {
      this.tab = tab;
    });
  }
}
</script>

<style scoped>
::-webkit-scrollbar {
  display: auto;
}
.dragableDiv {
  -webkit-app-region: drag;
  height: 100%;
  width: 100%;
}
.setting {
  height: calc(100% - 5px);
  padding-right: 10px;
  padding-left: 10px;
  overflow: hidden;
}
.mytab {
  height: 100%;
}
.mytab >>> .v-window__container {
  height: 100%;
}
.mytab >>> .v-window-item {
  height: 100%;
  overflow: auto;
  margin-left: 5px;
  margin-right: 5px;
}
</style>
