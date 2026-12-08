// Tombol "W" melayang, disuntik otomatis oleh miniapp-wcms-kit/taro-plugin.
function api() {
  if (typeof wx !== "undefined" && wx && wx.navigateTo) return wx;
  if (typeof my !== "undefined" && my && my.navigateTo) return my;
  if (typeof tt !== "undefined" && tt && tt.navigateTo) return tt;
  return null;
}
Component({
  properties: {
    url: { type: String, value: "/wcms-debug/index" },
    label: { type: String, value: "W" },
    color: { type: String, value: "#E50914" },
    left: { type: Number, value: 16 },
  },
  methods: {
    onTap() {
      const a = api();
      if (a) a.navigateTo({ url: this.data.url });
    },
  },
});
