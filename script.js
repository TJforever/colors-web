// 现在可以安全地导入
import 'hdr-color-input';
    
// 状态变量
let baseColor = { r: 255, g: 0, b: 255 }; // 默认初始颜色
    
// DOM 元素
const colorsContainer = document.querySelector("#colors");
const colorInput = document.querySelector('color-input');
    
// RGB值到十六进制颜色的转换函数
function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  }).join("").toUpperCase();
}
    
// 十六进制颜色到RGB的转换函数
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}
    
// RGB到HSL的转换函数
function rgbToHsl(r, g, b) {
  r /= 255, g /= 255, b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max == min) {
    h = s = 0; // 灰色
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}
    
// HSL到RGB的转换函数
function hslToRgb(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  let r, g, b;

  if (s === 0) {
    r = g = b = l; // 灰色
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}
    
// 计算两个颜色之间的差异 (简单的欧几里得距离近似)
function compareColors(color1, color2) {
  let hDiff = Math.abs(color1.r - color2.r);
  let sDiff = Math.abs(color1.g - color2.g);
  let lDiff = Math.abs(color1.b - color2.b);
  return hDiff + sDiff + lDiff;
}
    
// 过滤出与基准色相似的颜色
function getFiltered() {
  // 为了获得更好的体验，我们可以先排序，让最相似的排在前面
  const sortedColors = [...cssNamedColors].sort((a, b) => {
    const diffA = compareColors(baseColor, a);
    const diffB = compareColors(baseColor, b);
    return diffA - diffB;
  });

  // 返回前 N 个最相似的颜色，或者所有在容差范围内的颜色
  // 这里我们取前 15 个最相似的，避免列表过长，同时保证相关性
  return sortedColors.slice(0, 15); 
}
    
    
/**
 * 渲染颜色列表到页面
 */
function renderColors(colors) {
  const list = document.createElement("ul");
  
  if (colors.length === 0) {
    const emptyMsg = document.createElement("li");
    emptyMsg.style.gridColumn = "1 / -1";
    emptyMsg.style.textAlign = "center";
    emptyMsg.style.padding = "20px";
    emptyMsg.style.color = "#666";
    emptyMsg.innerText = "未找到相似颜色，请尝试调整容差或选择其他颜色。";
    list.appendChild(emptyMsg);
    return list;
  }

  for (let i in colors) {
    const leaf = document.createElement("li");
    
    // 创建颜色块
    const colorBlock = document.createElement("div");
    colorBlock.className = "color-block";
    colorBlock.style.backgroundColor = colors[i].hex;
    
    // 创建信息卡
    const infoBox = document.createElement("div");
    infoBox.className = "color-info";
    
    const name = document.createElement("strong");
    name.innerText = colors[i].name;
    
    const hex = document.createElement("span");
    hex.innerText = colors[i].hex;
    
    infoBox.appendChild(name);
    infoBox.appendChild(hex);
    
    // 将颜色块和信息卡添加到列表项
    leaf.appendChild(colorBlock);
    leaf.appendChild(infoBox);
    
    // 添加点击复制功能
    leaf.title = `点击复制 ${colors[i].hex}`;
    leaf.style.cursor = "pointer";
    leaf.addEventListener("click", () => {
      navigator.clipboard.writeText(colors[i].hex).then(() => {
        alert(`已复制: ${colors[i].hex} (${colors[i].name})`);
      });
    });

    list.appendChild(leaf);
  }
  return list;
}
    
    
/**
 * 主渲染函数
 */
function render() {
  // 渲染相似颜色
  colorsContainer.innerHTML = "";
  const filtered = getFiltered();
  const resultNode = renderColors(filtered);
  colorsContainer.appendChild(resultNode);
}
    
// 从颜色字符串中提取RGB值
function extractRGB(colorStr) {
  if (!colorStr) return null;
  
  // 处理十六进制颜色
  if (colorStr.startsWith('#')) {
    return hexToRgb(colorStr);
  }
  
  // 处理color()函数格式: color(srgb-linear 100% 0% 0%), color(display-p3 92% 20% 14%), etc.
  const colorFuncRegex = /^color\(\s*(.+?)\s*\)$/i;
  const colorFuncMatch = colorStr.match(colorFuncRegex);
  if (colorFuncMatch) {
    const parts = colorFuncMatch[1].split(/[,\s]+/).filter(v => v !== '');
    if (parts.length >= 4) {
      // 提取色彩空间和通道值
      const colorSpace = parts[0];
      const values = parts.slice(1, 4);
      
      // 转换百分比值到0-255范围
      const rgbValues = values.map(val => {
        if (val.includes('%')) {
          return Math.round(parseFloat(val) / 100 * 255);
        }
        return Math.round(parseFloat(val));
      });
      
      return {
        r: rgbValues[0],
        g: rgbValues[1],
        b: rgbValues[2]
      };
    }
  }
  
  // 处理RGB格式: rgb(100% 0% 0%), rgba(), srgb(), srgb-linear(), display-p3(), a98-rgb(), rec2020(), prophoto-rgb()
  const rgbRegex = /^(rgb|srgb|srgb-linear|display-p3|a98-rgb|rec2020|prophoto-rgb)a?\(\s*(.+?)\s*\)$/i;
  const rgbMatch = colorStr.match(rgbRegex);
  if (rgbMatch) {
    const values = rgbMatch[2].split(/[,\s]+/).filter(v => v !== '');
    if (values.length >= 3) {
      // 转换百分比值到0-255范围
      const rgbValues = values.slice(0, 3).map(val => {
        if (val.includes('%')) {
          return Math.round(parseFloat(val) / 100 * 255);
        }
        return Math.round(parseFloat(val));
      });
      
      return {
        r: rgbValues[0],
        g: rgbValues[1],
        b: rgbValues[2]
      };
    }
  }
  
  // 处理HSL格式: hsl(0 100% 50%), hsla()
  const hslRegex = /^hsla?\(\s*(.+?)\s*\)$/i;
  const hslMatch = colorStr.match(hslRegex);
  if (hslMatch) {
    const values = hslMatch[2].split(/[,\s]+/).filter(v => v !== '');
    if (values.length >= 3) {
      // 解析HSL值
      let h = parseFloat(values[0]);
      let s = parseFloat(values[1]);
      let l = parseFloat(values[2]);
      
      // 处理百分比值
      if (values[1].includes('%')) {
        s = parseFloat(values[1]) / 100;
      }
      if (values[2].includes('%')) {
        l = parseFloat(values[2]) / 100;
      }
      
      // 转换HSL到RGB
      return hslToRgb(h, s * 100, l * 100);
    }
  }
  
  // 处理HWB格式: hwb(0 0% 0%)
  const hwbRegex = /^hwb\(\s*(.+?)\s*\)$/i;
  const hwbMatch = colorStr.match(hwbRegex);
  if (hwbMatch) {
    const values = hwbMatch[2].split(/[,\s]+/).filter(v => v !== '');
    if (values.length >= 3) {
      // 解析HWB值
      let h = parseFloat(values[0]);
      let w = parseFloat(values[1]);
      let b = parseFloat(values[2]);
      
      // 处理百分比值
      if (values[1].includes('%')) w = parseFloat(values[1]) / 100;
      if (values[2].includes('%')) b = parseFloat(values[2]) / 100;
      
      // 转换HWB到HSL
      const s = (w + b) < 1 ? (1 - w - b) / (1 - Math.min(w, b)) : 0;
      const l = w + (1 - w - b) / 2;
      
      // 转换HSL到RGB
      return hslToRgb(h, s * 100, l * 100);
    }
  }
  
  // 处理LAB格式: lab(54% 81 70), oklab(63% .22 .12)
  const labRegex = /^(lab|oklab)\(\s*(.+?)\s*\)$/i;
  const labMatch = colorStr.match(labRegex);
  if (labMatch) {
    // 注意：实际LAB到RGB转换比较复杂，这里简化处理
    // 对于LAB颜色，我们将其近似转换为RGB
    const values = labMatch[2].split(/[,\s]+/).filter(v => v !== '');
    if (values.length >= 3) {
      // 解析LAB值
      let l = parseFloat(values[0]);
      let a = parseFloat(values[1]);
      let bVal = parseFloat(values[2]);
      
      // 处理百分比值
      if (values[0].includes('%')) {
        l = parseFloat(values[0]) / 100 * 100;
      }
      
      // 简化处理，将L值转换为灰度
      // 实际应用中需要使用完整的LAB到RGB转换算法
      const gray = Math.round((l / 100) * 255);
      return {
        r: gray,
        g: gray,
        b: gray
      };
    }
  }
  
  // 处理LCH格式: lch(54% 71% 41), oklch(63% 64% 29)
  const lchRegex = /^(lch|oklch)\(\s*(.+?)\s*\)$/i;
  const lchMatch = colorStr.match(lchRegex);
  if (lchMatch) {
    // 注意：实际LCH到RGB转换比较复杂，这里简化处理
    // 对于LCH颜色，我们将其转换为近似的HSL，再转换为RGB
    const values = lchMatch[2].split(/[,\s]+/).filter(v => v !== '');
    if (values.length >= 3) {
      let l = parseFloat(values[0]);
      let c = parseFloat(values[1]);
      let h = parseFloat(values[2]);
      
      // 处理百分比值
      if (values[0].includes('%')) l = parseFloat(values[0]) / 100 * 100;
      if (values[1].includes('%')) c = parseFloat(values[1]) / 100 * 128; // 近似转换
      
      // 转换LCH到近似的HSL
      const s = Math.min(100, (c / 128) * 100);
      
      // 转换HSL到RGB
      return hslToRgb(h, s, l);
    }
  }
  
  // 处理XYZ格式: xyz(41% 21% 3%), xyz-d50(43% 22% 2%), xyz-d65(41% 21% 3%)
  const xyzRegex = /^(xyz|xyz-d50|xyz-d65)\(\s*(.+?)\s*\)$/i;
  const xyzMatch = colorStr.match(xyzRegex);
  if (xyzMatch) {
    // 注意：实际XYZ到RGB转换比较复杂，这里简化处理
    // 对于XYZ颜色，我们将其近似转换为RGB
    const values = xyzMatch[2].split(/[,\s]+/).filter(v => v !== '');
    if (values.length >= 3) {
      // 转换百分比值到0-255范围
      const rgbValues = values.map(val => {
        if (val.includes('%')) {
          return Math.round(parseFloat(val) / 100 * 255);
        }
        return Math.round(parseFloat(val));
      });
      
      return {
        r: rgbValues[0],
        g: rgbValues[1],
        b: rgbValues[2]
      };
    }
  }
  
  return null;
}
    
// 处理颜色变化
function handleColorChange(colorStr) {
  if (colorStr) {
    // 尝试从颜色字符串中提取RGB值
    const rgb = extractRGB(colorStr);
    if (rgb) {
      baseColor = rgb;
      render();
    }
  }
}
    
    
// 监听颜色输入组件变化
function handleColorInputChange(e) {
  let colorStr = null;
  
  if (e.detail && e.detail.color) {
    colorStr = e.detail.color;
  } else if (e.detail && e.detail.value) {
    colorStr = e.detail.value;
  }
  
  if (colorStr) {
    handleColorChange(colorStr);
  }
}
    
// 添加多种事件监听
colorInput.addEventListener('change', handleColorInputChange);
colorInput.addEventListener('input', handleColorInputChange);
colorInput.addEventListener('color-change', handleColorInputChange);
colorInput.addEventListener('update', handleColorInputChange);
    
// 初始化渲染
render();