import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Calendar, Scissors, Phone, ChevronDown } from "lucide-react";
import salonHero from "@/assets/salon-hero.jpg";
import { cn } from "@/lib/utils";

const HeroSection = () => {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Hero Background with Overlay */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/70"></div>
        <img 
          src={salonHero} 
          alt="He & She Hairfix Unisex Salon Interior"
          className="w-full h-full object-cover"
          loading="eager"
        />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 container mx-auto px-4 text-center text-white pt-24">
        <motion.div 
          className="max-w-5xl mx-auto"
          variants={container}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={item} className="mb-6">
            <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 mb-6">
              <span className="h-2 w-2 rounded-full bg-primary mr-2"></span>
              <span className="text-sm font-medium">Now Open in Satna</span>
            </div>
          </motion.div>

          <motion.h1 
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight"
            variants={item}
          >
            <span className="block">Your Dream Look</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-rose-500">
              Starts Here
            </span>
          </motion.h1>
          
          <motion.p 
            className="text-xl md:text-2xl mb-6 text-gray-200 font-light max-w-3xl mx-auto"
            variants={item}
          >
            Experience premium hair care and styling services at He & She Hairfix Unisex Salon.
            Where beauty meets expertise in the heart of Satna.
          </motion.p>

          <motion.div 
            className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12"
            variants={item}
          >
            <Button 
              asChild 
              size="lg" 
              className="group w-full sm:w-auto bg-primary hover:bg-primary/90 text-white px-8 py-6 text-base font-medium rounded-xl transition-all hover:shadow-lg hover:shadow-primary/20"
            >
              <Link to="/booking" className="flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Book Appointment
              </Link>
            </Button>
            <Button 
              asChild 
              variant="outline" 
              size="lg" 
              className="w-full sm:w-auto bg-white/5 hover:bg-white/10 border-white/20 hover:border-white/30 text-white px-8 py-6 text-base font-medium rounded-xl transition-all"
            >
              <Link to="tel:+916263587072" className="flex items-center">
                <Phone className="w-5 h-5 mr-2" />
                Call Now
              </Link>
            </Button>
          </motion.div>

          {/* Quick Info */}
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center max-w-6xl mx-auto"
            variants={container}
          >
            <motion.div 
              className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:border-primary/50 transition-all group"
              variants={item}
              whileHover={{ y: -5 }}
            >
              <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mb-4 mx-auto group-hover:bg-primary/20 transition-colors">
                <Scissors className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Expert Stylists</h3>
              <p className="text-sm text-gray-300">Certified professionals with years of experience in the latest trends</p>
            </motion.div>
            
            <motion.div 
              className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:border-primary/50 transition-all group"
              variants={item}
              whileHover={{ y: -5 }}
            >
              <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mb-4 mx-auto group-hover:bg-primary/20 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-primary">
                  <path d="M12 2v20"></path>
                  <path d="M2 12h20"></path>
                  <path d="M2 6c0-1.1.9-2 2-2h3v20H4a2 2 0 0 1-2-2V6z"></path>
                  <path d="M22 18c0 1.1-.9 2-2 2h-3V4h3a2 2 0 0 1 2 2v12z"></path>
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Premium Products</h3>
              <p className="text-sm text-gray-300">Only the highest quality, professional-grade products</p>
            </motion.div>
            
            <motion.div 
              className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:border-primary/50 transition-all group"
              variants={item}
              whileHover={{ y: -5 }}
            >
              <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mb-4 mx-auto group-hover:bg-primary/20 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-primary">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Satisfaction Guaranteed</h3>
              <p className="text-sm text-gray-300">100% satisfaction or we'll make it right for you</p>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div 
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5, duration: 0.5 }}
      >
        <div className="flex flex-col items-center group">
          <span className="text-sm mb-2 text-white/70 group-hover:text-white transition-colors">Explore More</span>
          <ChevronDown className="w-5 h-5 text-white/70 group-hover:text-white animate-bounce transition-colors" />
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;