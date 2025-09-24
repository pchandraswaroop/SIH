import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, Zap, ArrowRight } from 'lucide-react';

const HomePage: React.FC = () => {
  const features = [
    {
      icon: <ShieldCheck className="h-8 w-8 text-white" />,
      title: 'Immutable Provenance',
      description: 'Leverage blockchain for a tamper-proof, verifiable history of every product from source to consumer.',
    },
    {
      icon: <Zap className="h-8 w-8 text-white" />,
      title: 'Real-time Tracking',
      description: 'Gain end-to-end visibility into the supply chain, preventing fraud and ensuring product authenticity.',
    },
    {
      icon: <Leaf className="h-8 w-8 text-white" />,
      title: 'Enhanced Trust',
      description: 'Build consumer confidence with QR-code based traceability, showcasing the genuine origin of Ayurvedic herbs.',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 text-gray-800">
      {/* Header */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-lg z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-green-600 to-emerald-600 p-2 rounded-lg">
                <Leaf className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">AyuTrace</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                to="/login"
                className="font-medium text-gray-600 hover:text-green-600 transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="bg-green-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-green-700 transition-all"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="pt-20 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight">
            Ensuring Authenticity in the <span className="text-green-600">Ayurvedic Supply Chain</span>
          </h2>
          <p className="mt-6 max-w-2xl mx-auto text-lg text-gray-600">
            AyuTrace provides a secure, transparent, and immutable platform to track Ayurvedic herbs from farm to pharmacy, powered by blockchain technology.
          </p>
          <div className="mt-10 flex justify-center">
            <Link
              to="/signup"
              className="bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold py-4 px-8 rounded-lg text-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 flex items-center"
            >
              Get Started <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section className="pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-transform duration-300">
                <div className="inline-block bg-gradient-to-r from-green-500 to-emerald-500 p-4 rounded-full mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-4xl font-bold text-gray-900 mb-8">Project Showcase</h3>
          <div className="aspect-w-16 aspect-h-9 rounded-lg overflow-hidden shadow-2xl">
            <video
              src="/Prakshalan__Digital_Guardian.mp4"
              controls
              className="w-full h-full object-cover"
            >
              Your browser does not support the video tag.
            </video>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-200">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 text-center text-gray-500">
          <p>&copy; {new Date().getFullYear()} AyuTrace. All rights reserved.</p>
          <p className="mt-1">A new standard for trust and transparency in Ayurveda.</p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
