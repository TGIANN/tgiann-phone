(function () {
  "use strict";

  var g = globalThis;
  if (g.componentsLoaded) return;
  g.componentsLoaded = true;

  var TEXTLESS_INPUTS = ["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image"];

  function notifyParent(kind) {
    if (g.parent && g.parent !== g) g.parent.postMessage({ __tgiannPhone: kind }, "*");
  }

  function phone(event, data) {
    var c = g.components;
    if (!c || typeof c.fetchPhone !== "function") return Promise.resolve(undefined);
    return c.fetchPhone(event, data);
  }

  function fetchNui(event, data, scriptName) {
    var target = typeof scriptName === "string" && scriptName !== "" ? scriptName : g.resourceName;
    if (target !== g.resourceName) {
      console.warn("[tgiann-phone] " + g.appName + " (" + g.resourceName + ") calls a callback of another resource (" + target + "); NUI strict mode can block this");
    }
    return fetch("https://" + target + "/" + event, { method: "post", body: JSON.stringify(data) })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status + " - " + res.statusText);
        return res.json();
      })
      .catch(function (err) {
        console.error("[tgiann-phone] fetchNui " + event + " (" + target + ") failed", err);
        return undefined;
      });
  }

  function onNuiEvent(name, cb) {
    var listener = function (event) {
      var data = event.data;
      if (data && typeof data === "object" && data.action === name) cb(data.data);
    };
    g.addEventListener("message", listener);
    return function () {
      g.removeEventListener("message", listener);
    };
  }

  function markCallbacks(buttons) {
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i] && buttons[i].cb) buttons[i].callbackId = i;
    }
  }

  function runButton(buttons, index) {
    var button = typeof index === "number" ? buttons[index] : undefined;
    if (button && typeof button.cb === "function") button.cb();
  }

  var popUpInputCb = null;

  function setPopUp(data) {
    popUpInputCb = null;
    if (!data || !data.buttons) return;
    markCallbacks(data.buttons);
    if (data.input && typeof data.input.onChange === "function") {
      popUpInputCb = data.input.onChange;
      data.input.onChange = true;
    }
    phone("SetPopUp", data).then(function (index) {
      runButton(data.buttons, index);
    });
  }

  function setContextMenu(data) {
    if (!data || !data.buttons) return;
    markCallbacks(data.buttons);
    phone("SetContextMenu", data).then(function (index) {
      runButton(data.buttons, index);
    });
  }

  function setContactModal(number) {
    if (!number) return;
    phone("SetContactModal", number);
  }

  function useComponent(cb, data) {
    if (!cb || !data || !data.component) return;
    phone("ShowComponent", data).then(
      function (result) {
        cb(result);
      },
      function (err) {
        console.log(err);
        cb(null);
      }
    );
  }

  function selectGallery(data) {
    if (!data) return;
    useComponent(data.cb, Object.assign({}, data, { component: "gallery" }));
  }

  function selectGIF(cb) {
    useComponent(cb, { component: "gif" });
  }

  function selectEmoji(cb) {
    useComponent(cb, { component: "emoji" });
  }

  function useCamera(cb, data) {
    useComponent(cb, Object.assign({}, data, { component: "camera" }));
  }

  function colorPicker(cb, data) {
    useComponent(cb, Object.assign({}, data, { customApp: true, component: "colorpicker" }));
  }

  function contactSelector(cb, data) {
    useComponent(cb, Object.assign({}, data, { component: "contactselector" }));
  }

  function getSettings() {
    return phone("GetSettings");
  }

  function getLocale(path, format) {
    return phone("GetLocale", { path: path, format: format });
  }

  function sendNotification(data) {
    if (!data || (!data.title && !data.content)) {
      console.log("[tgiann-phone] sendNotification needs a title or content");
      return;
    }
    data.app = g.appIdentifier;
    phone("SendNotification", data);
  }

  var settingsListeners = [];

  function onSettingsChange(cb) {
    if (typeof cb === "function") settingsListeners.push(cb);
  }

  function removeSettingsChangeListener(cb) {
    settingsListeners = settingsListeners.filter(function (listener) {
      return listener !== cb;
    });
  }

  g.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "settingsUpdated") {
      g.settings = data.settings;
      settingsListeners.slice().forEach(function (cb) {
        cb(data.settings);
      });
    } else if (data.type === "popUpInputChanged" && popUpInputCb) {
      popUpInputCb(data.value);
    }
  });

  function toggleInput(focused) {
    phone("toggleInput", focused === true);
  }

  function isTypingTarget(node) {
    if (!node || typeof node.tagName !== "string") return false;
    var tag = node.tagName.toLowerCase();
    if (tag === "textarea") return true;
    if (tag === "input") return TEXTLESS_INPUTS.indexOf(String(node.type).toLowerCase()) === -1;
    return node.isContentEditable === true;
  }

  document.addEventListener(
    "focusin",
    function (event) {
      if (isTypingTarget(event.target)) toggleInput(true);
    },
    true
  );
  document.addEventListener(
    "focusout",
    function (event) {
      if (isTypingTarget(event.target)) toggleInput(false);
    },
    true
  );

  function refreshInputs() {}

  document.addEventListener(
    "keydown",
    function (event) {
      if (event.key === "Escape") notifyParent("escape");
    },
    true
  );

  function createCall(data) {
    phone("CreateCall", data);
  }

  g.fetchNui = fetchNui;
  g.onNuiEvent = onNuiEvent;
  g.useNuiEvent = onNuiEvent;
  g.setPopUp = setPopUp;
  g.setContextMenu = setContextMenu;
  g.setContactModal = setContactModal;
  g.useComponent = useComponent;
  g.selectGallery = selectGallery;
  g.selectGIF = selectGIF;
  g.selectEmoji = selectEmoji;
  g.useCamera = useCamera;
  g.colorPicker = colorPicker;
  g.contactSelector = contactSelector;
  g.getSettings = getSettings;
  g.getLocale = getLocale;
  g.sendNotification = sendNotification;
  g.onSettingsChange = onSettingsChange;
  g.removeSettingsChangeListener = removeSettingsChangeListener;
  g.toggleInput = toggleInput;
  g.refreshInputs = refreshInputs;
  g.createCall = createCall;

  g.SetPopUp = setPopUp;
  g.SetContextMenu = setContextMenu;
  g.SetContactModal = setContactModal;
  g.UseComponent = useComponent;
  g.SelectGallery = selectGallery;
  g.SelectGIF = selectGIF;
  g.SelectEmoji = selectEmoji;
  g.GetSettings = getSettings;
  g.GetLocale = getLocale;
  g.SendNotification = sendNotification;
  g.OnSettingsChange = onSettingsChange;

  g.postMessage("componentsLoaded", "*");
  notifyParent("loaded");
})();
