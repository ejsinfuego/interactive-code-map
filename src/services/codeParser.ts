import { parse } from '@babel/parser';
import traverse from '@babel/traverse';
import * as t from '@babel/types';
import type { FileData, ParsedFile } from '../types/graph';

export class CodeParser {
  static parseFile(file: FileData): ParsedFile {
    try {
      const ast = parse(file.content, {
        sourceType: 'module',
        plugins: [
          'typescript',
          'jsx',
          'decorators-legacy',
          'classProperties',
          'dynamicImport',
        ],
      });

      const imports: Array<{ source: string; specifiers: string[] }> = [];
      const exports: string[] = [];
      const functions: Array<{
        name: string;
        calls: string[];
        lineStart: number;
        lineEnd: number;
      }> = [];

      traverse(ast, {
        ImportDeclaration(path) {
          const source = path.node.source.value;
          const specifiers: string[] = [];

          path.node.specifiers.forEach((spec) => {
            if (t.isImportDefaultSpecifier(spec)) {
              specifiers.push('default');
            } else if (t.isImportSpecifier(spec)) {
              specifiers.push(t.isIdentifier(spec.imported) ? spec.imported.name : 'unknown');
            } else if (t.isImportNamespaceSpecifier(spec)) {
              specifiers.push('*');
            }
          });

          imports.push({ source, specifiers });
        },

        ExportNamedDeclaration(path) {
          if (path.node.declaration) {
            if (t.isFunctionDeclaration(path.node.declaration) && path.node.declaration.id) {
              exports.push(path.node.declaration.id.name);
            } else if (t.isVariableDeclaration(path.node.declaration)) {
              path.node.declaration.declarations.forEach((decl) => {
                if (t.isIdentifier(decl.id)) {
                  exports.push(decl.id.name);
                }
              });
            }
          }
          path.node.specifiers?.forEach((spec) => {
            if (t.isExportSpecifier(spec) && t.isIdentifier(spec.exported)) {
              exports.push(spec.exported.name);
            }
          });
        },

        ExportDefaultDeclaration() {
          exports.push('default');
        },

        FunctionDeclaration(path) {
          if (!path.node.id) return;

          const functionName = path.node.id.name;
          const calls: string[] = [];

          // Find function calls within this function
          path.traverse({
            CallExpression(callPath) {
              if (t.isIdentifier(callPath.node.callee)) {
                calls.push(callPath.node.callee.name);
              } else if (t.isMemberExpression(callPath.node.callee)) {
                if (t.isIdentifier(callPath.node.callee.property)) {
                  calls.push(callPath.node.callee.property.name);
                }
              }
            },
          });

          functions.push({
            name: functionName,
            calls: [...new Set(calls)], // Remove duplicates
            lineStart: path.node.loc?.start.line || 0,
            lineEnd: path.node.loc?.end.line || 0,
          });
        },

        ArrowFunctionExpression(path) {
          // Handle arrow functions assigned to variables
          const parent = path.parent;
          if (t.isVariableDeclarator(parent) && t.isIdentifier(parent.id)) {
            const functionName = parent.id.name;
            const calls: string[] = [];

            path.traverse({
              CallExpression(callPath) {
                if (t.isIdentifier(callPath.node.callee)) {
                  calls.push(callPath.node.callee.name);
                } else if (t.isMemberExpression(callPath.node.callee)) {
                  if (t.isIdentifier(callPath.node.callee.property)) {
                    calls.push(callPath.node.callee.property.name);
                  }
                }
              },
            });

            functions.push({
              name: functionName,
              calls: [...new Set(calls)],
              lineStart: path.node.loc?.start.line || 0,
              lineEnd: path.node.loc?.end.line || 0,
            });
          }
        },
      });

      const lineCount = file.content.split('\n').length;

      return {
        path: file.path,
        imports,
        exports,
        functions,
        lineCount,
      };
    } catch (error) {
      console.error(`Error parsing file ${file.path}:`, error);
      // Return empty parsed file on error
      return {
        path: file.path,
        imports: [],
        exports: [],
        functions: [],
        lineCount: 0,
      };
    }
  }

  static parseFiles(files: FileData[]): ParsedFile[] {
    return files.map((file) => this.parseFile(file));
  }
}

