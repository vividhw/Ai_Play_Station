/**
 * AI模型适配器接口
 * 定义所有AI模型适配器必须实现的方法
 */

import type { AIModelConfig, AIDecisionRequest, AIDecisionResponse } from '../types/game';

/**
 * AI模型适配器接口
 */
export interface IAIModelAdapter {
  /** 模型配置 */
  config: AIModelConfig;
  
  /**
   * 发送聊天请求
   * @param messages 消息列表
   * @returns AI回复内容
   */
  chat(messages: Array<{ role: string; content: string }>): Promise<string>;
  
  /**
   * 验证配置是否有效
   * @returns 是否有效
   */
  validateConfig(): boolean;
}

/**
 * AI适配器工厂
 * 根据配置创建对应的适配器实例
 */
export class AIModelAdapterFactory {
  /**
   * 创建适配器
   * @param config AI模型配置
   * @returns 适配器实例
   */
  static createAdapter(config: AIModelConfig): IAIModelAdapter {
    switch (config.provider) {
      case 'openai':
        return new OpenAIAdapter(config);
      case 'anthropic':
        return new AnthropicAdapter(config);
      case 'qwen':
        return new QwenAdapter(config);
      case 'wenxin':
        return new WenxinAdapter(config);
      case 'glm':
        return new GLMAdapter(config);
      case 'ollama':
        return new OllamaAdapter(config);
      case 'custom':
        return new CustomAdapter(config);
      default:
        throw new Error(`不支持的AI提供商: ${config.provider}`);
    }
  }
}

/**
 * 基础适配器类
 * 提供通用的HTTP请求方法
 */
abstract class BaseAdapter implements IAIModelAdapter {
  config: AIModelConfig;
  
  constructor(config: AIModelConfig) {
    this.config = config;
  }
  
  abstract chat(messages: Array<{ role: string; content: string }>): Promise<string>;
  
  validateConfig(): boolean {
    return !!this.config.apiKey && !!this.config.model;
  }
  
  /**
   * 发送HTTP请求
   */
  protected async request(url: string, body: any, headers: Record<string, string> = {}): Promise<any> {
    const axios = require('axios');
    
    try {
      const response = await axios.post(url, body, {
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        timeout: 60000,
      });
      
      return response.data;
    } catch (error: any) {
      console.error('AI请求失败:', error.message);
      throw new Error(`AI请求失败: ${error.message}`);
    }
  }
}

/**
 * OpenAI适配器
 */
class OpenAIAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const response = await this.request(
      'https://api.openai.com/v1/chat/completions',
      {
        model: this.config.model,
        messages,
        temperature: this.config.temperature ?? 0.7,
        max_tokens: 1000,
      },
      {
        'Authorization': `Bearer ${this.config.apiKey}`,
      }
    );
    
    return response.choices[0]?.message?.content || '';
  }
}

/**
 * Anthropic适配器
 */
class AnthropicAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const response = await this.request(
      'https://api.anthropic.com/v1/messages',
      {
        model: this.config.model,
        messages: messages.filter(m => m.role !== 'system').map(m => ({
          role: m.role,
          content: m.content,
        })),
        system: messages.find(m => m.role === 'system')?.content,
        temperature: this.config.temperature ?? 0.7,
        max_tokens: 1000,
      },
      {
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      }
    );
    
    return response.content[0]?.text || '';
  }
}

/**
 * 通义千问适配器
 */
class QwenAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const response = await this.request(
      'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
      {
        model: this.config.model,
        input: {
          messages,
        },
        parameters: {
          temperature: this.config.temperature ?? 0.7,
          max_tokens: 1000,
        },
      },
      {
        'Authorization': `Bearer ${this.config.apiKey}`,
      }
    );
    
    return response.output?.text || '';
  }
}

/**
 * 文心一言适配器
 */
class WenxinAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    // 文心一言API需要access_token
    const response = await this.request(
      `https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/${this.config.model}?access_token=${this.config.apiKey}`,
      {
        messages,
        temperature: this.config.temperature ?? 0.7,
      },
      {
        'Content-Type': 'application/json',
      }
    );
    
    return response.result || '';
  }
}

/**
 * 智谱GLM适配器
 */
class GLMAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const response = await this.request(
      'https://open.bigmodel.cn/api/paas/v4/chat/completions',
      {
        model: this.config.model,
        messages,
        temperature: this.config.temperature ?? 0.7,
        max_tokens: 1000,
      },
      {
        'Authorization': `Bearer ${this.config.apiKey}`,
      }
    );
    
    return response.choices[0]?.message?.content || '';
  }
}

/**
 * Ollama适配器（本地模型）
 */
class OllamaAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const apiUrl = this.config.apiUrl || 'http://localhost:11434';
    
    const response = await this.request(
      `${apiUrl}/api/chat`,
      {
        model: this.config.model,
        messages,
        stream: false,
        options: {
          temperature: this.config.temperature ?? 0.7,
        },
      }
    );
    
    return response.message?.content || '';
  }
}

/**
 * 自定义适配器（OpenAI兼容格式）
 */
class CustomAdapter extends BaseAdapter {
  async chat(messages: Array<{ role: string; content: string }>): Promise<string> {
    const apiUrl = this.config.apiUrl || 'https://api.openai.com/v1';
    
    const response = await this.request(
      `${apiUrl}/chat/completions`,
      {
        model: this.config.model,
        messages,
        temperature: this.config.temperature ?? 0.7,
        max_tokens: 1000,
      },
      {
        'Authorization': `Bearer ${this.config.apiKey}`,
      }
    );
    
    return response.choices[0]?.message?.content || '';
  }
}
