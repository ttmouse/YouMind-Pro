import argparse
import os
import sys
from pathlib import Path
from datetime import datetime

# 尝试导入 google.generativeai，如果没有安装则提示
try:
    import google.generativeai as genai
except ImportError:
    print("错误: 未找到 'google-generativeai' 库。")
    print("请运行: pip install google-generativeai")
    sys.exit(1)

def generate_image(prompt, output_file=None):
    """
    使用 Gemini 模型生成内容/图片
    """
    # 配置 API
    # 建议将 API KEY 放入环境变量: export GEMINI_API_KEY="your_key"
    api_key = os.getenv("GEMINI_API_KEY", "sk-e5db4b0d6782406d8a233e2ecabb1c19")

    # 配置 GenAI
    genai.configure(
        api_key=api_key,
        transport='rest',
        client_options={'api_endpoint': 'http://127.0.0.1:8045'}
    )

    print(f"正在通过本地代理 (127.0.0.1:8045) 请求生成: '{prompt}'...")

    try:
        # 初始化模型
        # 注意：根据实际代理支持的模型名称进行调整
        model = genai.GenerativeModel('gemini-3-pro-image')

        # 发送生成请求
        response = model.generate_content(prompt)

        # 处理响应
        # 1. 如果响应包含图片数据 (标准 API 通常在 parts 中)
        if hasattr(response, 'parts'):
            for part in response.parts:
                if hasattr(part, 'mime_type') and part.mime_type.startswith('image/'):
                    # 确定文件名
                    if not output_file:
                        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                        ext = part.mime_type.split('/')[-1]
                        output_file = f"gemini_image_{timestamp}.{ext}"

                    # 保存图片
                    with open(output_file, 'wb') as f:
                        f.write(part.inline_data.data) # 或者是 part.blob
                    print(f"✅ 图片已保存至: {output_file}")
                    return

        # 2. 如果只是文本响应 (有些代理可能返回图片的 URL)
        if response.text:
            print("收到文本响应:")
            print(response.text)

            # 如果文本是 URL，尝试简单的下载提示
            if response.text.startswith("http"):
                print(f"提示: 响应看起来像是一个 URL，你可能需要手动下载。")

    except Exception as e:
        print(f"❌ 生成失败: {str(e)}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="通过本地 Gemini 代理生成图片")
    parser.add_argument("prompt", type=str, help="图片描述提示词")
    parser.add_argument("--output", "-o", type=str, help="输出文件名 (可选)", default=None)

    args = parser.parse_args()

    generate_image(args.prompt, args.output)
