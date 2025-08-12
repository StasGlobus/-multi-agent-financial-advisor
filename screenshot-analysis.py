#!/usr/bin/env python3
"""
Selenium screenshot analysis for Multi-Agent Dashboard
Takes screenshots to identify actual UI/UX issues
"""

from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.action_chains import ActionChains
import time
import os

def take_screenshots():
    # Setup Firefox options
    firefox_options = Options()
    firefox_options.add_argument("--headless")  # Run in background
    firefox_options.add_argument("--width=1920")
    firefox_options.add_argument("--height=1080")
    
    try:
        # Initialize the driver
        driver = webdriver.Firefox(options=firefox_options)
        driver.set_window_size(1920, 1080)
        
        print("🌐 Opening dashboard at http://localhost:3001")
        driver.get("http://localhost:3001")
        
        # Wait for page to load
        wait = WebDriverWait(driver, 10)
        wait.until(EC.presence_of_element_located((By.CLASS_NAME, "dashboard")))
        
        # Take initial screenshot
        print("📸 Taking initial dashboard screenshot...")
        driver.save_screenshot("dashboard-initial.png")
        
        # Try to find and click the analysis button
        try:
            analysis_btn = wait.until(EC.element_to_be_clickable((By.CLASS_NAME, "run-analysis-btn")))
            print("🚀 Found analysis button, clicking...")
            
            # Scroll to button to ensure it's visible
            driver.execute_script("arguments[0].scrollIntoView(true);", analysis_btn)
            time.sleep(1)
            
            # Take screenshot before clicking
            driver.save_screenshot("dashboard-before-analysis.png")
            
            # Click the analysis button
            analysis_btn.click()
            print("✅ Analysis started")
            
            # Wait a moment for agents to start
            time.sleep(3)
            driver.save_screenshot("dashboard-during-analysis.png")
            
            # Wait for analysis to complete or timeout after 30 seconds
            start_time = time.time()
            while time.time() - start_time < 30:
                try:
                    # Check if transparency panel is visible
                    transparency_panel = driver.find_element(By.ID, "dataTransparency")
                    if transparency_panel.is_displayed():
                        print("🔍 Agent transparency panel appeared!")
                        break
                except:
                    pass
                time.sleep(2)
            
            # Take final screenshot
            driver.save_screenshot("dashboard-final.png")
            
            # Try to scroll down to see transparency panel
            driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
            time.sleep(1)
            driver.save_screenshot("dashboard-scrolled-down.png")
            
            # Get page dimensions and scroll info
            page_height = driver.execute_script("return document.body.scrollHeight")
            window_height = driver.execute_script("return window.innerHeight")
            scroll_y = driver.execute_script("return window.pageYOffset")
            
            print(f"📏 Page analysis:")
            print(f"   - Page height: {page_height}px")
            print(f"   - Window height: {window_height}px") 
            print(f"   - Current scroll: {scroll_y}px")
            
            # Check if transparency panel exists and get its properties
            try:
                transparency_panel = driver.find_element(By.ID, "dataTransparency")
                panel_visible = transparency_panel.is_displayed()
                panel_location = transparency_panel.location
                panel_size = transparency_panel.size
                
                print(f"🔍 Transparency panel status:")
                print(f"   - Visible: {panel_visible}")
                print(f"   - Location: {panel_location}")
                print(f"   - Size: {panel_size}")
                
                # Check agent cards
                agent_cards = driver.find_elements(By.CLASS_NAME, "agent-data-card")
                print(f"   - Agent cards found: {len(agent_cards)}")
                
                if agent_cards:
                    first_card = agent_cards[0]
                    card_location = first_card.location
                    card_size = first_card.size
                    print(f"   - First card location: {card_location}")
                    print(f"   - First card size: {card_size}")
                
            except Exception as e:
                print(f"❌ Error checking transparency panel: {e}")
            
            # Check portfolio chart
            try:
                chart_canvas = driver.find_element(By.ID, "portfolioChart")
                chart_visible = chart_canvas.is_displayed()
                chart_location = chart_canvas.location
                chart_size = chart_canvas.size
                
                print(f"📊 Portfolio chart status:")
                print(f"   - Visible: {chart_visible}")
                print(f"   - Location: {chart_location}")
                print(f"   - Size: {chart_size}")
                
            except Exception as e:
                print(f"❌ Error checking portfolio chart: {e}")
                
        except Exception as e:
            print(f"❌ Error during analysis: {e}")
            driver.save_screenshot("dashboard-error.png")
        
        print("📸 Screenshots saved:")
        for filename in ["dashboard-initial.png", "dashboard-before-analysis.png", 
                        "dashboard-during-analysis.png", "dashboard-final.png", 
                        "dashboard-scrolled-down.png"]:
            if os.path.exists(filename):
                print(f"   - {filename}")
        
    except Exception as e:
        print(f"❌ Failed to take screenshots: {e}")
        
    finally:
        try:
            driver.quit()
        except:
            pass

if __name__ == "__main__":
    take_screenshots()