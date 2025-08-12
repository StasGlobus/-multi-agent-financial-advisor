#!/usr/bin/env node

/**
 * Dashboard Issue Analysis Tool
 * Analyzes the actual dashboard files to identify UI/UX issues
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Analyzing Multi-Agent Dashboard Issues...\n');

// Read the HTML file
const htmlPath = path.join(__dirname, 'web-dashboard', 'index.html');
const jsPath = path.join(__dirname, 'web-dashboard', 'dashboard.js');

if (!fs.existsSync(htmlPath)) {
    console.error('❌ HTML file not found at:', htmlPath);
    process.exit(1);
}

if (!fs.existsSync(jsPath)) {
    console.error('❌ JavaScript file not found at:', jsPath);
    process.exit(1);
}

const htmlContent = fs.readFileSync(htmlPath, 'utf8');
const jsContent = fs.readFileSync(jsPath, 'utf8');

console.log('📊 ANALYSIS RESULTS\n');

// Issue 1: Portfolio Chart Visibility
console.log('1. 📈 PORTFOLIO CHART ANALYSIS:');
if (htmlContent.includes('#portfolioChart')) {
    console.log('   ✅ Portfolio chart canvas element exists');
    
    // Check if Chart.js is loaded
    if (htmlContent.includes('chart.js')) {
        console.log('   ✅ Chart.js library is loaded');
        
        // Check for initialization
        if (jsContent.includes('new Chart(')) {
            console.log('   ✅ Chart initialization code found');
            
            // Check colors
            const colorMatches = jsContent.match(/backgroundColor:\s*\[([\s\S]*?)\]/);
            if (colorMatches) {
                console.log('   📊 Chart colors found:');
                const colors = colorMatches[1].split(',').map(c => c.trim().replace(/['"]/g, ''));
                colors.forEach((color, i) => {
                    if (color.startsWith('#') && color.length === 7) {
                        console.log(`      - Color ${i + 1}: ${color} ✅`);
                    } else {
                        console.log(`      - Color ${i + 1}: ${color} ⚠️ (might have low contrast)`);
                    }
                });
            }
        } else {
            console.log('   ❌ Chart initialization not found');
        }
    } else {
        console.log('   ❌ Chart.js library not loaded');
    }
} else {
    console.log('   ❌ Portfolio chart canvas not found');
}

console.log('\n2. 🔍 AGENT TRANSPARENCY ANALYSIS:');

// Check for data transparency panel
if (htmlContent.includes('dataTransparency')) {
    console.log('   ✅ Data transparency panel exists');
    
    // Check CSS for the panel
    const transparencyCSSMatch = htmlContent.match(/\.data-transparency\s*{([^}]*)}/);
    if (transparencyCSSMatch) {
        const css = transparencyCSSMatch[1];
        console.log('   📝 Transparency panel CSS:');
        
        if (css.includes('display: none')) {
            console.log('      - Default display: none ✅');
        }
        if (css.includes('grid-column: 1 / -1')) {
            console.log('      - Spans full width ✅');
        }
        if (css.includes('max-height') || css.includes('height:')) {
            const heightMatch = css.match(/(max-)?height:\s*([^;]+)/);
            if (heightMatch) {
                console.log(`      - Height constraint: ${heightMatch[2]} ${heightMatch[2].includes('vh') ? '✅' : '⚠️'}`);
            }
        }
    }
    
    // Check for agent cards container
    if (htmlContent.includes('agentDataContainer')) {
        console.log('   ✅ Agent data container exists');
        
        const containerCSSMatch = htmlContent.match(/\.agent-data-container\s*{([^}]*)}/);
        if (containerCSSMatch) {
            const css = containerCSSMatch[1];
            console.log('   📦 Container CSS:');
            
            if (css.includes('display: grid')) {
                console.log('      - Layout: CSS Grid ✅');
            } else if (css.includes('display: flex')) {
                console.log('      - Layout: Flexbox ⚠️ (might cause horizontal scrolling)');
            }
            
            if (css.includes('overflow-x: auto')) {
                console.log('      - Horizontal scroll: enabled ❌ (causes scrolling issues)');
            }
            
            if (css.includes('overflow-y: auto')) {
                console.log('      - Vertical scroll: enabled ⚠️');
            }
            
            const gapMatch = css.match(/gap:\s*([^;]+)/);
            if (gapMatch) {
                console.log(`      - Gap: ${gapMatch[1]} ${gapMatch[1].includes('px') ? '✅' : '⚠️'}`);
            }
        }
    }
    
    // Check agent card CSS
    const cardCSSMatch = htmlContent.match(/\.agent-data-card\s*{([^}]*)}/);
    if (cardCSSMatch) {
        const css = cardCSSMatch[1];
        console.log('   🃏 Agent card CSS:');
        
        const widthMatch = css.match(/(min-width|max-width|width):\s*([^;]+)/g);
        if (widthMatch) {
            widthMatch.forEach(match => {
                console.log(`      - ${match} ${match.includes('px') ? '✅' : '⚠️'}`);
            });
        }
        
        const heightMatch = css.match(/height:\s*([^;]+)/);
        if (heightMatch) {
            console.log(`      - Height: ${heightMatch[1]} ${heightMatch[1] === '100%' ? '❌ (causes height issues)' : '✅'}`);
        }
    }
    
} else {
    console.log('   ❌ Data transparency panel not found');
}

console.log('\n3. 🖱️ AUTO-SCROLLING ANALYSIS:');

// Check for problematic scrolling
const scrollIntoViewMatches = jsContent.match(/scrollIntoView/g);
if (scrollIntoViewMatches) {
    console.log(`   ⚠️ Found ${scrollIntoViewMatches.length} scrollIntoView call(s)`);
    
    // Look for specific instances
    if (jsContent.includes('panel.scrollIntoView')) {
        console.log('   ❌ Panel auto-scroll found - this causes disruption');
    }
} else {
    console.log('   ✅ No scrollIntoView calls found');
}

// Check for automatic scrolling in logs
if (jsContent.includes('logContainer.scrollTop = logContainer.scrollHeight')) {
    console.log('   ⚠️ Log auto-scroll found - might be disruptive');
} else {
    console.log('   ✅ No automatic log scrolling');
}

console.log('\n4. 📏 LAYOUT ANALYSIS:');

// Check main grid layout
const mainContentMatch = htmlContent.match(/\.main-content\s*{([^}]*)}/);
if (mainContentMatch) {
    const css = mainContentMatch[1];
    console.log('   📊 Main content grid:');
    
    const columnsMatch = css.match(/grid-template-columns:\s*([^;]+)/);
    if (columnsMatch) {
        console.log(`      - Columns: ${columnsMatch[1]}`);
    }
    
    const rowsMatch = css.match(/grid-template-rows:\s*([^;]+)/);
    if (rowsMatch) {
        console.log(`      - Rows: ${rowsMatch[1]}`);
        if (rowsMatch[1].includes('300px')) {
            console.log('      ❌ Fixed height row detected - might cause layout issues');
        }
    }
}

console.log('\n5. 📱 RESPONSIVE DESIGN ANALYSIS:');

// Check for media queries
const mediaQueryMatches = htmlContent.match(/@media[^{]+{/g);
if (mediaQueryMatches) {
    console.log(`   ✅ Found ${mediaQueryMatches.length} media query/queries`);
    mediaQueryMatches.forEach((query, i) => {
        console.log(`      ${i + 1}. ${query.replace('{', '').trim()}`);
    });
} else {
    console.log('   ❌ No responsive design media queries found');
}

console.log('\n6. 🎨 VISUAL DESIGN ANALYSIS:');

// Check for CSS custom properties
if (htmlContent.includes(':root')) {
    console.log('   ✅ CSS custom properties (design system) implemented');
    
    const customPropsMatch = htmlContent.match(/:root\s*{([^}]*)}/);
    if (customPropsMatch) {
        const props = customPropsMatch[1].match(/--[^:]+:/g);
        if (props) {
            console.log(`   📊 Custom properties defined: ${props.length}`);
            
            const colorProps = props.filter(p => p.includes('color') || p.includes('chart') || p.includes('accent'));
            if (colorProps.length > 0) {
                console.log(`   🎨 Color system properties: ${colorProps.length}`);
            }
        }
    }
} else {
    console.log('   ❌ No CSS custom properties found - basic styling only');
}

console.log('\n📋 ISSUE SUMMARY:');

let issues = [];

// Check for specific problems based on analysis
if (jsContent.includes('overflow-x: auto')) {
    issues.push('❌ Horizontal scrolling in agent cards causes poor UX');
}

if (jsContent.includes('scrollIntoView')) {
    issues.push('❌ Auto-scrolling disrupts user experience');
}

if (htmlContent.includes('height: 100%') && htmlContent.includes('agent-data-card')) {
    issues.push('❌ Fixed height agent cards cause layout problems');
}

if (!htmlContent.includes('@media')) {
    issues.push('❌ No responsive design for mobile devices');
}

const chartColors = jsContent.match(/backgroundColor:\s*\[([\s\S]*?)\]/);
if (chartColors && chartColors[1].includes('#667eea')) {
    issues.push('❌ Low-contrast chart colors reduce visibility');
}

if (issues.length === 0) {
    console.log('✅ No major issues detected in static analysis');
} else {
    console.log(`Found ${issues.length} issue(s):`);
    issues.forEach((issue, i) => {
        console.log(`   ${i + 1}. ${issue}`);
    });
}

console.log('\n🔧 RECOMMENDATIONS:');
console.log('   1. Replace horizontal scrolling with responsive grid layout');
console.log('   2. Remove all automatic scrollIntoView calls');
console.log('   3. Use flexible heights instead of fixed 100% heights');
console.log('   4. Implement high-contrast chart colors');
console.log('   5. Add comprehensive responsive breakpoints');
console.log('   6. Improve agent card readability and spacing');

console.log('\n✨ Run the debug tool at: http://localhost:8080/dashboard-debug.html');
console.log('   (Start local server: python3 -m http.server 8080)');